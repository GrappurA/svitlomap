import { describe, expect, it } from "vitest";
import type { EdgeCache } from "../src/http/edge-cache.ts";
import { handleRequest } from "../src/http/router.ts";
import { NOW, setup } from "./setup-api.ts";
import { BUILDING, setupReports } from "./setup-reports.ts";


/** An in-memory cache keyed by URL, and the background that fills it. */
function fakeEdge() {
  const kept = new Map<string, Response>();
  const cache: EdgeCache = {
    async match(request) { return kept.get(request.url)?.clone(); },
    async put(request, response) { kept.set(request.url, response); },
    async delete(request) { return kept.delete(request.url); },
  };
  const pending: Promise<unknown>[] = [];
  const background = {
    waitUntil: (promise: Promise<unknown>) => { pending.push(promise); },
    fetch: (() => { throw new Error("no fetch"); }) as never,
    cache,
  };
  return { kept, background, settle: () => Promise.all(pending) };
}

const counting = (calls: string[]): RateLimit => ({
  async limit({ key }) { calls.push(key); return { success: true }; },
});

const later = (seconds: number) => new Date(NOW.getTime() + seconds * 1000);

describe("edge cache", () => {
  it("answers a repeated GET from the cache, without D1 or the cap", async () => {
    const { db, sqlite } = setup();
    const { kept, background, settle } = fakeEdge();
    const calls: string[] = [];
    const env = { DB: db, READ_LIMIT: counting(calls) };
    const get = (path: string) => handleRequest(new Request(`https://x${path}`), env, NOW, background);
    expect(await (await get("/api/houses?street=1")).json()).toEqual(["39-Б"]);
    await settle();
    expect([...kept.keys()]).toEqual(["https://x/api/houses?street=1"]);
    sqlite.exec("DROP TABLE houses");
    expect(await (await get("/api/houses?street=1")).json()).toEqual(["39-Б"]);
    expect(calls).toHaveLength(1);
  });

  it("keys on the route's own parameters only, so junk and no-cache never reach D1", async () => {
    const { db, sqlite } = setup();
    const { kept, background, settle } = fakeEdge();
    const env = { DB: db };
    await handleRequest(new Request("https://x/api/houses?street=1"), env, NOW, background);
    await settle();
    sqlite.exec("DROP TABLE houses");
    const junk = new Request("https://x/api/houses?x=9&street=1", {
      headers: { "cache-control": "no-cache", pragma: "no-cache" },
    });
    expect((await handleRequest(junk, env, NOW, background)).status).toBe(200);
    expect(kept.size).toBe(1);
  });

  it("tells the browser only what is left of max-age, and drops expired copies", async () => {
    const { db, sqlite } = setup();
    const { background, settle } = fakeEdge();
    const env = { DB: db };
    const get = (now: Date) =>
      handleRequest(new Request("https://x/api/houses?street=1"), env, now, background);
    await get(NOW);
    await settle();
    const hit = await get(later(3000));
    expect(hit.headers.get("cache-control")).toBe("public, max-age=600");
    expect(hit.headers.get("x-stored-at")).toBeNull();
    sqlite.exec("DROP TABLE houses");
    expect((await get(later(3600))).status).toBe(500);
  });

  it("keeps its own max-age when Cloudflare rewrites the kept copy to 4 hours", async () => {
    const { db } = setup();
    const { kept, background, settle } = fakeEdge();
    const match = background.cache.match;
    background.cache.match = async (request) => {
      const found = await match(request);
      found?.headers.set("cache-control", "public, max-age=14400");
      return found;
    };
    const get = (now: Date) =>
      handleRequest(new Request("https://x/api/reports"), { DB: db }, now, background);
    await get(NOW);
    await settle();
    expect(kept.size).toBe(1);
    const hit = await get(later(10));
    expect(hit.headers.get("cache-control")).toBe("public, max-age=20");
    expect(hit.headers.get("x-kept-max-age")).toBeNull();
  });

  it("forgets the cached feed after an accepted report", async () => {
    const api = setupReports();
    const { kept, background, settle } = fakeEdge();
    const env = { DB: api.db };
    await handleRequest(new Request("https://x/api/reports?junk=1"), env, NOW, background);
    await settle();
    expect([...kept.keys()]).toEqual(["https://x/api/reports"]);
    const sent = await handleRequest(new Request("https://x/api/reports", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(api.report(BUILDING)),
    }), env, NOW, background);
    expect(sent.status).toBe(201);
    await settle();
    expect(kept.size).toBe(0);
  });

  it("never keeps errors or no-store answers", async () => {
    const { db } = setup();
    const { kept, background, settle } = fakeEdge();
    await handleRequest(new Request("https://x/api/houses?street=x"), { DB: db }, NOW, background);
    await handleRequest(new Request("https://x/api/push-key"), { DB: db }, NOW, background);
    await settle();
    expect(kept.size).toBe(0);
  });
});
