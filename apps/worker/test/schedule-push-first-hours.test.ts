// The push for hours published during the day itself (docs/unpublished-hours-plan.md, step 4).
import { afterEach, describe, expect, it, vi } from "vitest";
import { ENDPOINT } from "./setup-alerts.ts";
import { groups, kyiv, off, setupSchedulePush, TODAY } from "./setup-schedule-push.ts";

afterEach(() => vi.restoreAllMocks());

const CITY = "vinnytsia";
const EVENING = groups({ "1.1": [off("08:00", "10:00"), off("18:00", "20:00")] });

/** A phone with lines V (1.1) and W (2.1) in Вінниця, whose day is not published. */
function phone() {
  const api = setupSchedulePush();
  api.addLine("h1", "V", ["1.1"], ENDPOINT, [null, null], CITY);
  api.addLine("h1", "W", ["2.1"], ENDPOINT, [null, null], CITY);
  const publish = (json: string, at: Date, city = CITY) => api.store(TODAY, json, at, city);
  return { ...api, publish };
}
const types = (pushes: Record<string, unknown>[]) => pushes.map((push) => push.type);

describe("hours published during the day", () => {
  it("sends one «Графік на сьогодні» with what is still ahead", async () => {
    const api = phone();
    expect(await api.run(kyiv("00:05"))).toEqual([]); // no city has hours: still remembered
    expect(api.sent("today")).toHaveLength(1);
    expect(await api.run(kyiv("12:00"))).toEqual([]);
    api.publish(EVENING, kyiv("12:05"));
    expect(await api.run(kyiv("12:05"))).toEqual([{
      type: "tomorrow", date: TODAY, count: 1, ttl: (20 - 12) * 3600 - 5 * 60, // the last outage's end
      lines: [{ lineId: "V", periods: [off("18:00", "20:00")] }, { lineId: "W", periods: [] }],
    }]);
    expect(await api.run(kyiv("12:15"))).toEqual([]);
  });

  it("then sends later changes as changes, all 3 of them", async () => {
    const api = phone();
    await api.run(kyiv("00:05"));
    api.publish(EVENING, kyiv("12:05"));
    await api.run(kyiv("12:05"));
    for (const [from, count] of [["17:00", 1], ["16:00", 2], ["15:00", 3]] as const) {
      api.publish(groups({ "1.1": [off(from, "20:00")] }), kyiv("12:15"));
      expect(await api.run(kyiv("12:15"))).toMatchObject([{ type: "today_changed", count }]);
    }
  });

  it("is not sent at night, nor at 07:00 for hours that came at night", async () => {
    const api = phone();
    await api.run(kyiv("00:35"));
    api.publish(EVENING, kyiv("04:15"));
    expect(await api.run(kyiv("04:15"))).toEqual([]);
    api.publish(EVENING, kyiv("07:00"));
    expect(await api.run(kyiv("07:00"))).toEqual([]);
  });

  it("is not sent when no outage is ahead, and leaves out a line whose outages are over", async () => {
    const none = phone();
    await none.run(kyiv("00:05"));
    none.publish(groups({ "1.1": [off("08:00", "10:00")] }), kyiv("12:05"));
    expect(await none.run(kyiv("12:05"))).toEqual([]);
    const over = phone();
    await over.run(kyiv("00:05"));
    over.publish(groups({ "1.1": [off("08:00", "10:00")], "2.1": [off("18:00", "20:00")] }), kyiv("12:05"));
    expect((await over.run(kyiv("12:05")))[0]!.lines).toEqual([
      { lineId: "W", periods: [off("18:00", "20:00")] },
    ]);
  });

  it("is not sent for a newly saved line, on a new phone or an old one", async () => {
    const api = phone();
    await api.run(kyiv("00:05"));
    api.publish(groups(), kyiv("12:05"));
    await api.run(kyiv("12:05"));
    api.publish(EVENING, kyiv("12:15"));
    await api.run(kyiv("12:15"));
    api.addLine("h1", "X", ["1.1"], ENDPOINT, [null, null], CITY);
    api.addLine("h2", "Y", ["1.1"], ENDPOINT, [null, null], CITY);
    expect(await api.run(kyiv("12:25"))).toEqual([]);
    expect(await api.run(kyiv("12:35"))).toEqual([]);
  });

  it("is not sent after a night of failed reads: a stale copy is not an unpublished day", async () => {
    const api = phone();
    api.publish(EVENING, kyiv("22:00", "2026-12-12")); // stored the evening before, then no reads
    expect(await api.run(kyiv("00:05"))).toEqual([]);
    expect(await api.run(kyiv("08:00"))).toEqual([]);
    api.publish(EVENING, kyiv("08:10"));
    expect(await api.run(kyiv("08:10"))).toEqual([]);
  });

  it("is sent once a day per phone, over all cities", async () => {
    const api = phone();
    api.addLine("h1", "L", ["1.1"]); // Lviv
    await api.run(kyiv("00:05"));
    api.publish(EVENING, kyiv("12:05"), "lviv");
    expect(await api.run(kyiv("12:05"))).toMatchObject([{ type: "tomorrow", lines: [{ lineId: "L" }] }]);
    api.publish(EVENING, kyiv("12:15"));
    expect(await api.run(kyiv("12:15"))).toEqual([]);
  });

  it("shares a push with a change of another line", async () => {
    const api = phone();
    api.addLine("h1", "L", ["1.1"]);
    api.publish(groups({ "1.1": [off("18:00", "20:00")] }), kyiv("11:55"), "lviv");
    await api.run(kyiv("11:55"));
    api.publish(groups({ "1.1": [off("16:00", "20:00")] }), kyiv("12:05"), "lviv");
    api.publish(EVENING, kyiv("12:05"));
    const pushes = await api.run(kyiv("12:05"));
    expect(types(pushes)).toEqual(["today_changed"]);
    expect(pushes[0]!.lines.map((line: { lineId: string }) => line.lineId)).toEqual(["L", "V", "W"]);
    expect(await api.run(kyiv("12:15"))).toEqual([]);
  });

  it("is tried again when the push service was down", async () => {
    const api = phone();
    await api.run(kyiv("00:05"));
    api.publish(EVENING, kyiv("12:05"));
    api.fetch.mockResolvedValueOnce(new Response(null, { status: 503 }));
    await api.run(kyiv("12:05"));
    expect(types(await api.run(kyiv("12:15")))).toEqual(["tomorrow"]);
    expect(await api.run(kyiv("12:25"))).toEqual([]);
  });

  it("says nothing just after midnight about an unpublished day", async () => {
    const api = phone();
    expect(await api.run(kyiv("00:05"))).toEqual([]);
    expect(await api.run(kyiv("00:25"))).toEqual([]);
  });

  it("covers one subqueue left unknown, as LOE does", async () => {
    const api = setupSchedulePush();
    api.addLine("h1", "L", ["1.1"]);
    api.store(TODAY, groups({ "1.1": null }), kyiv("09:00"));
    expect(await api.run(kyiv("09:00"))).toEqual([]);
    api.store(TODAY, EVENING, kyiv("09:10"));
    expect(await api.run(kyiv("09:10"))).toMatchObject([{ type: "tomorrow", date: TODAY }]);
  });
});
