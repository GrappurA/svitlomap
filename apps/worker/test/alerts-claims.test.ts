// Claims of a message, undoing them after a failed push, and the hourly spacing.
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Claim, claimStatement, unclaimStatements } from "../src/db/alert-sending.ts";
import { hashDevice } from "../src/reports/hash.ts";
import { NOW } from "./setup-api.ts";
import { alertBody, LINE, outageThenReturn, report, THIRD, withAlert } from "./setup-alerts.ts";
import { DEVICE, minutes, OTHER } from "./setup-reports.ts";

afterEach(() => vi.restoreAllMocks());

describe("claims", () => {
  it("lets only one of two concurrent claims through", async () => {
    const api = await withAlert();
    const claim = claimFor(await hashDevice(THIRD));
    const [one, two] = await Promise.all([
      claimStatement(api.db, claim).all(), claimStatement(api.db, { ...claim, id: "b" }).all()]);
    expect([one.results.length, two.results.length].sort()).toEqual([0, 1]);
    // A claim for an alert that is gone writes nothing.
    await claimStatement(api.db, { ...claim, deviceHash: "nobody" }).all();
    expect(api.table("alert_sent")).toHaveLength(1);
  });

  it("undoes only its own claim", async () => {
    const api = await withAlert();
    const first = claimFor(await hashDevice(THIRD));
    await claimStatement(api.db, first).all();
    const second = { ...first, id: "b", at: "2026-12-13T14:00:00.000Z", offAt: "2026-12-13T13:30:00.000Z",
      latestOk: "2026-12-13T13:00:00.000Z" };
    expect((await claimStatement(api.db, second).all()).results).toHaveLength(1);
    await api.db.batch(unclaimStatements(api.db, first)); // too late: replaced
    expect(api.table("alert_sent").map((row) => [row.sent_at, row.claim]))
      .toEqual([[second.at, "b"]]);
    await api.db.batch(unclaimStatements(api.db, second));
    expect(api.table("alert_sent").map((row) => [row.sent_at, row.claim]))
      .toEqual([[first.at, null]]);
    await api.db.batch(unclaimStatements(api.db, first)); // its claim id is gone now
    expect(api.table("alert_sent")).toHaveLength(1);
  });
});

describe("sending return alerts: retries and spacing", () => {
  it("retries after a failed push on the next report", async () => {
    const api = await withAlert();
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.replyWith(async () => new Response(null, { status: 503 }));
    await outageThenReturn(api);
    expect(api.table("alert_sent")).toEqual([]);

    api.replyWith(async () => new Response(null, { status: 201 }));
    await report(api, THIRD, "on", minutes(NOW, 6));
    await api.settle();
    expect(api.fetch).toHaveBeenCalledTimes(2);
    expect(api.table("alert_sent").map((row) => row.sent_at))
      .toEqual([minutes(NOW, 6).toISOString()]);
  });

  it("restores the earlier send time when a later push fails", async () => {
    const api = await withAlert();
    await outageThenReturn(api);
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.replyWith(async () => new Response(null, { status: 500 }));
    await outageThenReturn(api, minutes(NOW, 100));
    expect(api.fetch).toHaveBeenCalledTimes(2);
    expect(api.table("alert_sent").map((row) => [row.sent_at, row.prev_sent_at, row.claim]))
      .toEqual([[NOW.toISOString(), null, null]]);
  });

  it("sends at most once an hour per line and subqueue", async () => {
    const api = await withAlert();
    await outageThenReturn(api);
    await report(api, DEVICE, "off", minutes(NOW, 10));
    await report(api, OTHER, "off", minutes(NOW, 15));
    await report(api, DEVICE, "on", minutes(NOW, 35));
    await report(api, OTHER, "on", minutes(NOW, 40)); // a new outage, but within the hour
    await api.settle();
    expect(api.fetch).toHaveBeenCalledTimes(1);
    await report(api, THIRD, "on", minutes(NOW, 65));
    await api.settle();
    expect(api.fetch).toHaveBeenCalledTimes(2);
  });

  it("does not send twice for one outage across alerts off and on", async () => {
    const api = await withAlert();
    await outageThenReturn(api);
    expect((await api.call("/api/alerts/off", { device: THIRD, lineId: LINE.id })).status).toBe(201);
    expect(api.table("alert_sent")).toHaveLength(1);
    expect((await api.call("/api/alerts", alertBody({ device: THIRD }))).status).toBe(201);
    await report(api, THIRD, "on", minutes(NOW, 6));
    await api.settle();
    expect(api.fetch).toHaveBeenCalledTimes(1);
  });
});

function claimFor(deviceHash: string): Claim {
  return {
    deviceHash, lineId: LINE.id, subqueue: "1.1", id: "a", offAt: "2026-12-13T11:00:00.000Z",
    latestOk: "2026-12-13T11:00:00.000Z", at: NOW.toISOString(),
  };
}
