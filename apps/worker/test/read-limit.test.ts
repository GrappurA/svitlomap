import { describe, expect, it } from "vitest";
import { handleRequest } from "../src/http/router.ts";
import { callerKey } from "../src/http/read-limit.ts";
import { NOW, setup } from "./setup-api.ts";

/** A limiter that allows `cap` calls per key and records the keys. */
function fakeLimiter(cap: number) {
  const counts = new Map<string, number>();
  const limiter: RateLimit = {
    async limit({ key }) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return { success: counts.get(key)! <= cap };
    },
  };
  return { limiter, counts };
}

const from = (ip: string, init: RequestInit = {}) =>
  (path: string) => new Request(`https://x${path}`, { ...init, headers: { "cf-connecting-ip": ip } });

describe("per-IP cap", () => {
  it("answers 429 with retry-after once an IP is over the cap", async () => {
    const { db } = setup();
    const { limiter } = fakeLimiter(2);
    const env = { DB: db, READ_LIMIT: limiter };
    const request = from("203.0.113.5");
    const statuses = [];
    for (let i = 0; i < 3; i++) {
      statuses.push((await handleRequest(request("/api/houses?street=1"), env, NOW)).status);
    }
    expect(statuses).toEqual([200, 200, 429]);
    const refused = await handleRequest(request("/api/schedule"), env, NOW);
    expect(refused.headers.get("retry-after")).toBe("60");
    expect(await refused.json()).toEqual({ error: "too many requests" });
  });

  it("counts other IPs apart, and POSTs too", async () => {
    const { db } = setup();
    const { limiter, counts } = fakeLimiter(1);
    const env = { DB: db, READ_LIMIT: limiter };
    await handleRequest(from("203.0.113.5")("/api/houses?street=1"), env, NOW);
    expect((await handleRequest(from("203.0.113.6")("/api/houses?street=1"), env, NOW)).status)
      .toBe(200);
    const post = new Request("https://x/api/feedback", {
      method: "POST", body: "{}", headers: { "cf-connecting-ip": "203.0.113.5" },
    });
    const refused = await handleRequest(post, env, NOW);
    expect([refused.status, await refused.json()]).toEqual([429, { error: "rate_limited" }]);
    expect(refused.headers.get("retry-after")).toBe("60");
    expect([...counts.keys()]).toEqual(["ip:203.0.113.5", "ip:203.0.113.6"]);
  });

  it("never caps turning alerts off", async () => {
    const { db } = setup();
    const { limiter, counts } = fakeLimiter(0);
    const off = new Request("https://x/api/alerts/off", {
      method: "POST", body: "{}", headers: { "cf-connecting-ip": "203.0.113.5" },
    });
    expect((await handleRequest(off, { DB: db, READ_LIMIT: limiter }, NOW)).status).not.toBe(429);
    expect(counts.size).toBe(0);
  });

  it("does not count unknown paths", async () => {
    const { db } = setup();
    const { limiter, counts } = fakeLimiter(1);
    await handleRequest(from("203.0.113.5")("/api/nope"), { DB: db, READ_LIMIT: limiter }, NOW);
    expect(counts.size).toBe(0);
  });

  it("keys IPv6 callers by their /64", () => {
    const key = (ip: string) => callerKey(from(ip)("/"));
    expect(key("2001:db8:1:2:aaaa::1")).toBe(key("2001:db8:1:2:bbbb::9"));
    expect(key("2001:db8:1:3::1")).not.toBe(key("2001:db8:1:2::1"));
  });
});
