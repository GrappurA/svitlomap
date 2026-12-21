// Audit fix F3: a wider IPv6 count for alerts, a test push to new addresses, and the owner email
// near the cap.
import { ALERT_LIMITS } from "@svitlomap/shared";
import { describe, expect, it, vi } from "vitest";
import { ipWideNetwork } from "../src/reports/hash.ts";
import { NOW } from "./setup-api.ts";
import { alertBody, decryptPush, ENDPOINT, LINE, setupAlerts, SUBSCRIPTION } from "./setup-alerts.ts";

const device = (n: number) => `0b6c6f2e-1c2d-4e5f-8a9b-${n.toString(16).padStart(12, "0")}`;
const signUp = (api: Pick<ReturnType<typeof setupAlerts>, "call">, n: number, ip: string, now = NOW) =>
  api.call("/api/alerts", alertBody({ device: device(n), line: { ...LINE, id: `l${n}` } }), { ip, now });

describe("ipWideNetwork", () => {
  it("gives the /48 of IPv6 and nothing for IPv4", () => {
    expect(ipWideNetwork("2001:0db8:00a1:1234::1")).toBe("2001:db8:a1");
    expect(ipWideNetwork("2001:db8::1")).toBe("2001:db8:0");
    expect(ipWideNetwork("203.0.113.5")).toBeNull();
    expect(ipWideNetwork("::ffff:203.0.113.5")).toBeNull();
  });
});

describe("alert writes per IPv6 /48", () => {
  it(`allows ${ALERT_LIMITS.networkWritesPerDay} a day from many /64s of one /48, then refuses`, async () => {
    const api = setupAlerts();
    for (let n = 0; n < ALERT_LIMITS.networkWritesPerDay; n++) {
      expect((await signUp(api, n, `2001:db8:1:${n.toString(16)}::1`)).status).toBe(201);
    }
    expect(await signUp(api, 999, "2001:db8:1:ffff::1"))
      .toEqual({ status: 429, body: { error: "rate_limited" } });
    expect((await signUp(api, 1000, "2001:db8:2:1::1")).status).toBe(201); // another /48
  });

  it("leaves IPv4 as before: two counts per sign-up, 60 a day per address", async () => {
    const api = setupAlerts();
    expect((await signUp(api, 1, "203.0.113.5")).status).toBe(201);
    expect(api.table("rate_hits")).toHaveLength(2);
    const v6 = setupAlerts();
    expect((await signUp(v6, 1, "2001:db8:1:1::1")).status).toBe(201);
    expect(v6.table("rate_hits")).toHaveLength(3);
  });
});

describe("test push to a new address", () => {
  it("sends one welcome push, stores the alert on 201, and never tests a stored address again", async () => {
    const api = setupAlerts();
    expect((await api.call("/api/alerts", alertBody())).status).toBe(201);
    expect(api.welcomeFetch).toHaveBeenCalledTimes(1);
    const [url, init] = api.welcomeFetch.mock.calls[0]!;
    expect(url).toBe(ENDPOINT);
    expect(init.headers).toMatchObject({ ttl: "60" });
    expect(await decryptPush(new Uint8Array(init.body as ArrayBuffer))).toEqual({ type: "welcome" });
    expect((await api.call("/api/alerts", alertBody({ line: { ...LINE, id: "two" } }))).status).toBe(201);
    expect(api.welcomeFetch).toHaveBeenCalledTimes(1);
    expect(api.table("alerts")).toHaveLength(2);
  });

  it.each([
    ["404", async () => new Response(null, { status: 404 })],
    ["410", async () => new Response(null, { status: 410 })],
    ["no answer in time", async () => { throw new DOMException("timed out", "TimeoutError"); }],
  ])("refuses the sign-up on %s, stores nothing, and counts the try", async (_name, reply) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const api = setupAlerts();
    api.welcomeWith(reply);
    expect(await api.call("/api/alerts", alertBody()))
      .toEqual({ status: 424, body: { error: "push_failed" } });
    expect(api.table("alerts")).toEqual([]);
    expect(api.table("rate_hits")).toHaveLength(2);
    vi.restoreAllMocks();
  });

  it("waits at most 5 seconds for the push service", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const api = setupAlerts();
    await api.call("/api/alerts", alertBody());
    expect(timeout).toHaveBeenCalledWith(5_000);
    vi.restoreAllMocks();
  });

  it("does not test an address made up on a host that is not allowed: refused before", async () => {
    const api = setupAlerts();
    const body = alertBody({ subscription: { ...SUBSCRIPTION, endpoint: "https://evil.example/x" } });
    expect((await api.call("/api/alerts", body)).status).toBe(400);
    expect(api.welcomeFetch).not.toHaveBeenCalled();
  });
});

describe("owner email near the cap", () => {
  function withEmail(stored: number) {
    const api = setupAlerts();
    const send = vi.fn(async (_message: unknown) => {});
    api.env.EMAIL = { send } as unknown as SendEmail;
    api.env.FEEDBACK_TO = "owner@example.com";
    const insert = api.sqlite.prepare(
      `INSERT INTO alerts (device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth, created_at,
        confirmed_at) VALUES (?, 'l', 49.84, 24.03, '["1.1"]', ?, ?, ?, 't', 't')`);
    for (let n = 0; n < stored; n++) insert.run(`h${n}`, `${ENDPOINT}${n}`, SUBSCRIPTION.p256dh, SUBSCRIPTION.auth);
    return { ...api, email: send };
  }

  it(`emails once a Kyiv day when a sign-up makes ${ALERT_LIMITS.ownerEmailAt} or more`, async () => {
    const api = withEmail(ALERT_LIMITS.ownerEmailAt - 1);
    expect((await signUp(api, 1, "203.0.113.5")).status).toBe(201);
    await api.settle();
    expect(api.email).toHaveBeenCalledTimes(1);
    expect(api.email.mock.calls[0]![0]).toMatchObject({
      to: "owner@example.com", subject: "SvitloMap: майже вичерпано ліміт сповіщень",
    });
    expect((api.email.mock.calls[0]![0] as { text: string }).text).toContain("400");
    expect((await signUp(api, 2, "203.0.113.6")).status).toBe(201);
    await api.settle();
    expect(api.email).toHaveBeenCalledTimes(1);
    const nextDay = new Date(NOW.getTime() + 24 * 3600_000);
    expect((await signUp(api, 3, "203.0.113.7", nextDay)).status).toBe(201);
    await api.settle();
    expect(api.email).toHaveBeenCalledTimes(2);
  });

  it("stays quiet below the mark", async () => {
    const api = withEmail(ALERT_LIMITS.ownerEmailAt - 2);
    expect((await signUp(api, 1, "203.0.113.5")).status).toBe(201);
    await api.settle();
    expect(api.email).not.toHaveBeenCalled();
  });
});
