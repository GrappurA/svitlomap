// Schedule pushes: failed pushes, the per-run cap, gone subscriptions, lines without a building,
// concurrent runs and cleanup.
import { SCHEDULE_ALERTS } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendSchedulePushes } from "../src/alerts/schedule-push.ts";
import { deleteOldData } from "../src/db/cleanup.ts";
import { PUSHES_AT_ONCE } from "../src/push/send-all.ts";
import { alertBody, ENDPOINT, LINE, outageThenReturn, THIRD } from "./setup-alerts.ts";
import { groups, kyiv, off, setupSchedulePush, TODAY, TOMORROW } from "./setup-schedule-push.ts";

const rules: { pushesPerRun: number } = SCHEDULE_ALERTS;
const CAP = rules.pushesPerRun;

afterEach(() => {
  vi.restoreAllMocks();
  rules.pushesPerRun = CAP;
});

const AT = kyiv("14:00");

function withTomorrow(devices = 1) {
  const api = setupSchedulePush();
  for (let n = 0; n < devices; n++) api.addLine(`h${n}`, "A", ["1.1"], `${ENDPOINT}${n}`);
  api.store(TODAY, groups(), AT);
  api.store(TOMORROW, groups({ "1.1": [off("08:00", "12:00")] }), AT);
  return api;
}

describe("schedule pushes: failures", () => {
  it("restores a first claim when the push fails, so the next run retries", async () => {
    const api = withTomorrow();
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.replyWith(async () => new Response(null, { status: 500 }));
    await api.run(AT);
    expect(api.sent("tomorrow")).toEqual([]);

    api.replyWith(async () => new Response(null, { status: 201 }));
    expect(await api.run(kyiv("14:10"))).toHaveLength(1);
    expect(api.sent("tomorrow")).toMatchObject([{ sent_count: 1, claim: null }]);
  });

  it("restores the earlier record when a change push fails", async () => {
    const api = withTomorrow();
    await api.run(AT);
    const before = api.sent("tomorrow")[0];
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.replyWith(async () => { throw new TypeError("offline"); });
    api.store(TOMORROW, groups({ "1.1": [off("09:00", "12:00")] }), kyiv("14:10"));
    expect(await api.run(kyiv("14:10"))).toHaveLength(1);
    expect(api.sent("tomorrow")).toMatchObject([{
      fingerprint: before.fingerprint, sent_count: 1, prev_fingerprint: null, claim: null,
    }]);
    api.replyWith(async () => new Response(null, { status: 201 }));
    expect((await api.run(kyiv("14:20"))).map((p) => p.type)).toEqual(["tomorrow_changed"]);
  });

  it.each([404, 410])("deletes the phone's alerts when the service answers %i", async (status) => {
    const api = withTomorrow();
    api.replyWith(async () => new Response(null, { status }));
    await api.run(AT);
    expect(api.table("alerts")).toEqual([]);
  });

  it("lets only one of two overlapping runs send", async () => {
    const api = withTomorrow();
    await Promise.all([
      sendSchedulePushes(api.db, api.fetch, api.env, AT),
      sendSchedulePushes(api.db, api.fetch, api.env, AT),
    ]);
    expect(api.fetch).toHaveBeenCalledTimes(1);
  });
});

describe("schedule pushes: limits", () => {
  it(`sends at most ${SCHEDULE_ALERTS.pushesPerRun} per run and the rest in the next`, async () => {
    const extra = 5;
    const api = withTomorrow(SCHEDULE_ALERTS.pushesPerRun + extra);
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await api.run(AT)).toHaveLength(SCHEDULE_ALERTS.pushesPerRun);
    expect(warned).toHaveBeenCalledWith(expect.stringContaining(`${extra} wait`));
    expect(api.sent("tomorrow")).toHaveLength(SCHEDULE_ALERTS.pushesPerRun);
    expect(await api.run(kyiv("14:10"))).toHaveLength(extra);
  });

  it("reaches 500 phones in one run with the paid plan's cap, a few at a time", async () => {
    rules.pushesPerRun = 500;
    const api = withTomorrow(500);
    let running = 0;
    let most = 0;
    api.replyWith(async () => {
      most = Math.max(most, ++running);
      await new Promise((resolve) => setTimeout(resolve, 0));
      running--;
      return new Response(null, { status: 201 });
    });
    expect(await api.run(AT)).toHaveLength(500);
    expect(most).toBe(PUSHES_AT_ONCE);
  });

  it("sends warnings first when over the cap", async () => {
    const api = withTomorrow(SCHEDULE_ALERTS.pushesPerRun);
    api.addLine("late", "W", ["2.1"], `${ENDPOINT}w`);
    api.store(TODAY, groups({ "2.1": [off("14:20", "15:00")] }), AT);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const pushes = await api.run(AT);
    // A few pushes are encrypted at once, so the order they reach the service varies a little.
    expect(pushes).toHaveLength(SCHEDULE_ALERTS.pushesPerRun);
    expect(pushes).toContainEqual(expect.objectContaining({ type: "warning", lines: [expect.objectContaining({ lineId: "W" })] }));
  });

  it("reads the push key only when there is something to send", async () => {
    const api = withTomorrow();
    const signed = vi.spyOn(crypto.subtle, "sign");
    const imported = vi.spyOn(crypto.subtle, "importKey");
    await api.run(AT);
    expect(signed).toHaveBeenCalled();
    imported.mockClear();
    await sendSchedulePushes(api.db, api.fetch, api.env, kyiv("14:10"));
    expect(imported).not.toHaveBeenCalled();
  });

  it("keeps no claim when the push key cannot be read, so a later run retries", async () => {
    const api = withTomorrow();
    const env = { ...api.env, VAPID_PRIVATE_KEY: "broken" };
    await sendSchedulePushes(api.db, api.fetch, env, AT);
    expect(api.fetch).not.toHaveBeenCalled();
    expect(api.sent("tomorrow")).toEqual([]);
    expect(await api.run(kyiv("14:10"))).toHaveLength(1);
  });

  it("does nothing without push keys", async () => {
    const api = withTomorrow();
    await sendSchedulePushes(api.db, api.fetch, { DB: api.db }, AT);
    expect(api.fetch).not.toHaveBeenCalled();
    expect(api.sent()).toEqual([]);
  });
});

describe("lines without a building", () => {
  it("get schedule pushes but no return alerts", async () => {
    const api = setupSchedulePush();
    const line = { ...LINE, lat: null, lon: null };
    expect((await api.call("/api/alerts", alertBody({ device: THIRD, line }))).status).toBe(201);
    expect(api.table("alerts")).toMatchObject([{ lat: null, lon: null }]);
    await outageThenReturn(api);
    expect(api.fetch).not.toHaveBeenCalled();

    api.store(TODAY, groups(), AT);
    api.store(TOMORROW, groups({ "1.1": [off("08:00", "12:00")] }), AT);
    expect(await api.run(AT)).toMatchObject([{ type: "tomorrow", lines: [{ lineId: LINE.id }] }]);
  });
});

describe("cleanup", () => {
  it(`deletes schedule_sent rows after ${SCHEDULE_ALERTS.keepMs / 3_600_000} hours`, async () => {
    const api = withTomorrow();
    await api.run(AT);
    await deleteOldData(api.db, new Date(AT.getTime() + SCHEDULE_ALERTS.keepMs - 1));
    expect(api.sent().length).toBeGreaterThan(0);
    await deleteOldData(api.db, new Date(AT.getTime() + SCHEDULE_ALERTS.keepMs + 1));
    expect(api.sent()).toEqual([]);
  });
});
