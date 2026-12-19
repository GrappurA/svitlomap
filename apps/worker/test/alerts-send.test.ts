// Return alerts sent after accepted «є» reports. The push service is a mock; nothing leaves.
import { ALERT_LIMITS } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hashDevice } from "../src/reports/hash.ts";
import { NOW } from "./setup-api.ts";
import {
  alertBody, decryptPush, ENDPOINT, LINE, outageThenReturn, report, setupAlerts, SUBSCRIPTION,
  THIRD, withAlert,
} from "./setup-alerts.ts";
import { DEVICE, minutes, OTHER } from "./setup-reports.ts";

afterEach(() => vi.restoreAllMocks());

describe("sending return alerts", () => {
  it("pushes one encrypted ReturnMessage when two devices confirm a return", async () => {
    const api = await withAlert();
    await outageThenReturn(api);
    expect(api.fetch).toHaveBeenCalledTimes(1);
    const [url, init] = api.fetch.mock.calls[0]!;
    expect(url).toBe(ENDPOINT);
    expect(init.redirect).toBe("manual");
    const headers = init.headers as Record<string, string>;
    expect(headers["content-encoding"]).toBe("aes128gcm");
    expect(headers.authorization).toMatch(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/);
    expect(Number(headers.ttl)).toBeGreaterThan(0);
    expect(await decryptPush(init.body as Uint8Array<ArrayBuffer>)).toEqual({
      type: "return", lineId: LINE.id, subqueue: "1.1", at: NOW.toISOString(),
    });
    expect(api.table("alert_sent")).toEqual([{
      device_hash: await hashDevice(THIRD), line_id: LINE.id, subqueue: "1.1",
      sent_at: NOW.toISOString(), prev_sent_at: null, claim: null, // cleared once sent
    }]);
  });

  it("sends once per outage, and again after a new one", async () => {
    const api = await withAlert();
    await outageThenReturn(api);
    await report(api, THIRD, "on", minutes(NOW, 6));
    await api.settle();
    expect(api.fetch).toHaveBeenCalledTimes(1);

    await outageThenReturn(api, minutes(NOW, 100));
    expect(api.fetch).toHaveBeenCalledTimes(2);
  });

  it("works for saved-line reports too", async () => {
    const api = await withAlert();
    const line = { type: "line", subqueues: ["1.1"] };
    await report(api, DEVICE, "off", minutes(NOW, -60), line);
    await report(api, OTHER, "off", minutes(NOW, -55), line);
    await report(api, DEVICE, "on", minutes(NOW, -5), line);
    await report(api, OTHER, "on", NOW, line);
    await api.settle();
    expect(api.fetch).toHaveBeenCalledTimes(1);
  });

  it("needs the power known off first", async () => {
    const api = await withAlert();
    await report(api, DEVICE, "on", minutes(NOW, -5));
    await report(api, OTHER, "on", NOW);
    await api.settle();
    expect(api.fetch).not.toHaveBeenCalled();
  });

  it("uses today's schedule as the outage, unless it is stale", async () => {
    const schedule = '{"1.1":[{"from":"12:00","to":"13:30"}]}'; // Kyiv; NOW is 14:00 there
    for (const [fetchedAt, sends] of [[NOW, 1], [minutes(NOW, -120), 0]] as const) {
      const api = await withAlert();
      api.sqlite.prepare("INSERT INTO schedules (date, source_updated_at, fetched_at, groups_json) VALUES ('2026-12-13', NULL, ?, ?)")
        .run(fetchedAt.toISOString(), schedule);
      await report(api, DEVICE, "on", minutes(NOW, -5));
      await report(api, OTHER, "on", NOW);
      await api.settle();
      expect(api.fetch).toHaveBeenCalledTimes(sends);
    }
  });

  it("leaves alerts of other subqueues and those out of reach", async () => {
    const api = setupAlerts();
    await api.call("/api/alerts", alertBody({ device: THIRD, line: { ...LINE, subqueues: ["2.1"] } }));
    const far = { ...LINE, id: "far", lat: 49.845 }; // about 560 m north
    await api.call("/api/alerts", alertBody({ device: THIRD, line: far }));
    await outageThenReturn(api);
    expect(api.fetch).not.toHaveBeenCalled();
  });

  it("does nothing without push keys or on «немає» reports", async () => {
    const noKeys = setupAlerts({ keys: false });
    noKeys.sqlite.prepare("INSERT INTO alerts (device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth, created_at, confirmed_at) VALUES ('h', ?, 49.84, 24.03, '[\"1.1\"]', ?, ?, ?, 't', 't')")
      .run(LINE.id, ENDPOINT, SUBSCRIPTION.p256dh, SUBSCRIPTION.auth);
    await outageThenReturn(noKeys);
    expect(noKeys.fetch).not.toHaveBeenCalled();
    expect(noKeys.table("alert_sent")).toEqual([]);

    const api = await withAlert();
    await report(api, DEVICE, "off", NOW);
    expect(api.tasks).toHaveLength(0);
  });

  it(`sends at most ${ALERT_LIMITS.pushesPerReport} pushes per report`, async () => {
    const api = setupAlerts();
    const insert = api.sqlite.prepare(
      "INSERT INTO alerts (device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth, created_at, confirmed_at) VALUES (?, 'l', 49.84, 24.03, '[\"1.1\"]', ?, ?, ?, 't', 't')");
    for (let n = 0; n < ALERT_LIMITS.pushesPerReport + 5; n++) {
      insert.run(`h${n}`, `${ENDPOINT}${n}`, SUBSCRIPTION.p256dh, SUBSCRIPTION.auth);
    }
    await outageThenReturn(api);
    expect(api.fetch).toHaveBeenCalledTimes(ALERT_LIMITS.pushesPerReport);
    // The rest were not marked as sent, so a later report can still reach them.
    expect(api.table("alert_sent")).toHaveLength(ALERT_LIMITS.pushesPerReport);
    await report(api, THIRD, "on", minutes(NOW, 6));
    await api.settle();
    expect(api.fetch).toHaveBeenCalledTimes(ALERT_LIMITS.pushesPerReport + 5);
  });

  it.each([404, 410])("deletes the subscription's alerts when the service answers %i", async (status) => {
    const api = await withAlert();
    await api.call("/api/alerts", alertBody({ device: THIRD, line: { ...LINE, id: "two" } }));
    api.replyWith(async () => new Response("gone", { status }));
    await outageThenReturn(api);
    expect(api.fetch).toHaveBeenCalledTimes(2);
    expect(api.table("alerts")).toEqual([]);
    expect(api.table("alert_sent")).toEqual([]);
  });

  it("keeps the alert on other failures, and logs no endpoint or key", async () => {
    const api = await withAlert();
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    api.replyWith(async () => { throw new TypeError(`fetch to ${ENDPOINT} failed`); });
    await outageThenReturn(api);
    api.replyWith(async () => new Response(null, { status: 500 }));
    await outageThenReturn(api, minutes(NOW, 100));
    expect(api.fetch).toHaveBeenCalledTimes(2);
    expect(api.table("alerts")).toHaveLength(1);
    const text = JSON.stringify(logged.mock.calls);
    expect(logged).toHaveBeenCalled();
    for (const secret of [ENDPOINT, "fcm", SUBSCRIPTION.p256dh, SUBSCRIPTION.auth, "49.84"]) {
      expect(text).not.toContain(secret);
    }
  });

  it("answers the report before the push service does", async () => {
    const api = await withAlert();
    api.replyWith(() => new Promise<Response>(() => {})); // never answers
    await report(api, DEVICE, "off", minutes(NOW, -60));
    await report(api, OTHER, "off", minutes(NOW, -55));
    await report(api, DEVICE, "on", minutes(NOW, -5));
    expect(await report(api, OTHER, "on", NOW)).toEqual({ status: 201, body: {} });
    expect(api.tasks.length).toBeGreaterThan(0);
  });

  it("never fetches a stored endpoint that is not a known push service", async () => {
    const api = setupAlerts();
    api.sqlite.prepare("INSERT INTO alerts (device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth, created_at, confirmed_at) VALUES ('h', 'l', 49.84, 24.03, '[\"1.1\"]', ?, ?, ?, 't', 't')")
      .run("https://evil.example/x", SUBSCRIPTION.p256dh, SUBSCRIPTION.auth);
    await outageThenReturn(api);
    expect(api.fetch).not.toHaveBeenCalled();
    expect(api.table("alerts")).toEqual([]);
  });
});
