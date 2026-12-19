// GET /api/push-key, POST /api/alerts and /api/alerts/off.
import { ALERT_LIMITS } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { deleteOldData } from "../src/db/cleanup.ts";
import { hashDevice } from "../src/reports/hash.ts";
import { NOW } from "./setup-api.ts";
import { alertBody, ENDPOINT, LINE, setupAlerts, SUBSCRIPTION, VAPID_ENV } from "./setup-alerts.ts";
import { DEVICE, OTHER } from "./setup-reports.ts";

const device = (n: number) => `0b6c6f2e-1c2d-4e5f-8a9b-${n.toString(16).padStart(12, "0")}`;
const line = (id: string) => ({ ...LINE, id });

describe("GET /api/push-key", () => {
  it("gives the public key, uncached", async () => {
    const { get } = setupAlerts();
    const response = await get("/api/push-key");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ key: VAPID_ENV.VAPID_PUBLIC_KEY });
  });

  it("is null without push keys", async () => {
    const { get } = setupAlerts({ keys: false });
    expect(await (await get("/api/push-key")).json()).toEqual({ key: null });
  });
});

describe("POST /api/alerts", () => {
  it("stores the line under the hashed device, and replaces and renews it when sent again", async () => {
    const { call, table } = setupAlerts();
    expect(await call("/api/alerts", alertBody())).toEqual({ status: 201, body: {} });
    const moved = { ...LINE, lat: 49.841, subqueues: ["1.1", "2.1"] };
    const later = new Date(NOW.getTime() + 3600_000);
    expect((await call("/api/alerts", alertBody({ line: moved }), { now: later })).status).toBe(201);
    expect(table("alerts")).toEqual([{
      device_hash: await hashDevice(DEVICE), line_id: LINE.id, lat: 49.841, lon: 24.03,
      subqueues: '["1.1","2.1"]', endpoint: ENDPOINT, p256dh: SUBSCRIPTION.p256dh,
      auth: SUBSCRIPTION.auth, created_at: NOW.toISOString(), confirmed_at: later.toISOString(),
      city: "lviv", // no city in the body: taken from the point
    }]);
    expect(table("rate_hits").map((row) => row.action)).toEqual(["alert", "alert", "alert", "alert"]);
  });

  it("stores the city the line names, or the one its point is in", async () => {
    const { call, table } = setupAlerts();
    const vinnytsia = { ...LINE, lat: 49.2331, lon: 28.4682 };
    expect((await call("/api/alerts", alertBody({ line: vinnytsia }))).status).toBe(201);
    expect(table("alerts").map((row) => row.city)).toEqual(["vinnytsia"]);
    const named = { ...LINE, lat: null, lon: null, city: "vinnytsia" };
    expect((await call("/api/alerts", alertBody({ line: named }))).status).toBe(201);
    expect(table("alerts").map((row) => row.city)).toEqual(["vinnytsia"]);
    const unknown = { ...LINE, city: "test" };
    expect((await call("/api/alerts", alertBody({ line: unknown }))).status).toBe(400);
  });

  it("is refused without push keys", async () => {
    const { call, table } = setupAlerts({ keys: false });
    expect((await call("/api/alerts", alertBody())).status).toBe(503);
    expect(table("alerts")).toEqual([]);
  });

  it.each([
    ["not JSON", "{", 400, "bad_request"],
    ["an unknown push host", alertBody({ subscription: { ...SUBSCRIPTION, endpoint: "https://evil.example/x" } }), 400, "bad_request"],
    ["a key off the curve", alertBody({ subscription: { ...SUBSCRIPTION, p256dh: `BA${"A".repeat(85)}` } }), 400, "bad_request"],
    ["a point outside every city", alertBody({ line: { ...LINE, lat: 50.45, lon: 30.52 } }), 422, "outside_area"],
    ["a huge body", alertBody({ line: { ...LINE, id: "x".repeat(4000) } }), 413, "too_large"],
  ])("refuses %s", async (_name, body, status, error) => {
    const { call, table } = setupAlerts();
    expect(await call("/api/alerts", body)).toEqual({ status, body: { error } });
    expect(table("alerts")).toEqual([]);
    expect(table("rate_hits")).toEqual([]);
  });

  it("takes a long real-world endpoint", async () => {
    const { call } = setupAlerts();
    const endpoint = `https://wns2-par02p.notify.windows.com/w/?token=${"B".repeat(700)}`;
    const body = alertBody({ subscription: { ...SUBSCRIPTION, endpoint } });
    expect((await call("/api/alerts", body)).status).toBe(201);
  });

  it(`allows ${ALERT_LIMITS.linesPerDevice} lines per device, and replacing one`, async () => {
    const { call } = setupAlerts();
    for (let n = 0; n < ALERT_LIMITS.linesPerDevice; n++) {
      expect((await call("/api/alerts", alertBody({ line: line(`l${n}`) }))).status).toBe(201);
    }
    expect(await call("/api/alerts", alertBody({ line: line("more") })))
      .toEqual({ status: 429, body: { error: "rate_limited" } });
    expect((await call("/api/alerts", alertBody({ line: line("l0") }))).status).toBe(201);
    expect((await call("/api/alerts", alertBody({ device: OTHER }))).status).toBe(201);
  });

  it(`stops at ${ALERT_LIMITS.totalAlerts} alerts in all`, async () => {
    const { call, sqlite } = setupAlerts();
    const insert = sqlite.prepare(
      "INSERT INTO alerts (device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth, created_at, confirmed_at) VALUES (?, 'l', 49.84, 24.03, '[\"1.1\"]', 'e', 'p', 'a', 't', 't')");
    for (let n = 1; n < ALERT_LIMITS.totalAlerts; n++) insert.run(`h${n}`);
    expect((await call("/api/alerts", alertBody())).status).toBe(201);
    expect((await call("/api/alerts", alertBody({ device: OTHER }))).status).toBe(429);
    expect((await call("/api/alerts", alertBody())).status).toBe(201); // a replacement
  });

  it("limits writes per device and per IP over a day", async () => {
    const { call } = setupAlerts();
    for (let n = 0; n < ALERT_LIMITS.deviceWritesPerDay; n++) {
      expect((await call("/api/alerts", alertBody())).status).toBe(201);
    }
    expect((await call("/api/alerts", alertBody())).status).toBe(429);
    const tomorrow = new Date(NOW.getTime() + 24 * 3600_000 + 1);
    expect((await call("/api/alerts", alertBody(), { now: tomorrow })).status).toBe(201);

    const shared = setupAlerts();
    for (let n = 0; n < ALERT_LIMITS.ipWritesPerDay; n++) {
      const body = alertBody({ device: device(n) });
      expect((await shared.call("/api/alerts", body, { ip: "198.51.100.7" })).status).toBe(201);
    }
    const next = alertBody({ device: device(999) });
    expect((await shared.call("/api/alerts", next, { ip: "198.51.100.7" })).status).toBe(429);
    expect((await shared.call("/api/alerts", next, { ip: "198.51.100.8" })).status).toBe(201);
  });
});

describe("POST /api/alerts/off", () => {
  it("removes only this device's line, and keeps what was sent (it holds no position)", async () => {
    const { call, table, sqlite } = setupAlerts();
    await call("/api/alerts", alertBody());
    await call("/api/alerts", alertBody({ line: line("kept") }));
    await call("/api/alerts", alertBody({ device: OTHER }));
    const mine = await hashDevice(DEVICE);
    const sent = sqlite.prepare(
      "INSERT INTO alert_sent (device_hash, line_id, subqueue, sent_at) VALUES (?, ?, '1.1', 't')");
    sent.run(mine, LINE.id);
    sent.run(mine, "kept");

    expect(await call("/api/alerts/off", { device: DEVICE, lineId: LINE.id }))
      .toEqual({ status: 201, body: {} });
    expect(table("alerts").map((row) => [row.device_hash === mine, row.line_id]))
      .toEqual([[true, "kept"], [false, LINE.id]]);
    expect(table("alert_sent").map((row) => row.line_id)).toEqual([LINE.id, "kept"]);
  });

  it("is never limited and never counted, even past the daily caps", async () => {
    const { call, table } = setupAlerts();
    for (let n = 0; n < ALERT_LIMITS.deviceWritesPerDay; n++) await call("/api/alerts", alertBody());
    const hits = table("rate_hits").length;
    expect((await call("/api/alerts", alertBody())).status).toBe(429);
    for (let n = 0; n < ALERT_LIMITS.ipWritesPerDay + 5; n++) {
      expect((await call("/api/alerts/off", { device: DEVICE, lineId: LINE.id })).status).toBe(201);
    }
    expect(table("alerts")).toEqual([]);
    expect(table("rate_hits")).toHaveLength(hits);
  });

  it("keeps the strict parsing and the size cap", async () => {
    const { call } = setupAlerts();
    expect((await call("/api/alerts/off", { device: DEVICE, lineId: LINE.id, x: 1 })).status)
      .toBe(400);
    expect(await call("/api/alerts/off", { device: DEVICE, lineId: "x".repeat(4000) }))
      .toEqual({ status: 413, body: { error: "too_large" } });
  });

  it("answers 201 when there was nothing, and works without push keys", async () => {
    const { call } = setupAlerts({ keys: false });
    expect(await call("/api/alerts/off", { device: DEVICE, lineId: "none" }))
      .toEqual({ status: 201, body: {} });
    expect((await call("/api/alerts/off", { device: DEVICE })).status).toBe(400);
  });
});

describe("cleanup", () => {
  const DAY = 24 * 3600_000;
  const at = (days: number) => new Date(NOW.getTime() + days * DAY);

  it("deletes alerts not sent again for 30 days, with their sent rows", async () => {
    const { call, db, table, sqlite } = setupAlerts();
    await call("/api/alerts", alertBody());
    await call("/api/alerts", alertBody({ device: OTHER }), { now: at(20) });
    const sent = sqlite.prepare(
      "INSERT INTO alert_sent (device_hash, line_id, subqueue, sent_at) VALUES (?, ?, '1.1', ?)");
    sent.run(await hashDevice(DEVICE), LINE.id, at(29.9).toISOString());
    sent.run(await hashDevice(OTHER), LINE.id, at(29.9).toISOString());

    await deleteOldData(db, at(29.9));
    expect(table("alerts")).toHaveLength(2);
    await deleteOldData(db, at(30.1));
    expect(table("alerts").map((row) => row.device_hash)).toEqual([await hashDevice(OTHER)]);
    expect(table("alert_sent").map((row) => row.device_hash)).toEqual([await hashDevice(OTHER)]);
  });

  it("renewing an alert keeps it", async () => {
    const { call, db, table } = setupAlerts();
    await call("/api/alerts", alertBody());
    await call("/api/alerts", alertBody(), { now: at(25) });
    await deleteOldData(db, at(50));
    expect(table("alerts")).toHaveLength(1);
  });

  it("prunes sent rows after a day, alert or not", async () => {
    const { call, db, table, sqlite } = setupAlerts();
    await call("/api/alerts", alertBody());
    const sent = sqlite.prepare(
      "INSERT INTO alert_sent (device_hash, line_id, subqueue, sent_at) VALUES (?, ?, '1.1', ?)");
    sent.run(await hashDevice(DEVICE), LINE.id, NOW.toISOString());
    sent.run("gone", "l", at(0.5).toISOString());
    await deleteOldData(db, at(1.2));
    expect(table("alert_sent").map((row) => row.device_hash)).toEqual(["gone"]);
    expect(table("alerts")).toHaveLength(1);
    expect(table("rate_hits")).toEqual([]);
  });
});
