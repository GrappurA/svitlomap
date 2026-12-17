// Schedule pushes from the cron: tomorrow, warnings, today changed. The push service is a mock.
import { afterEach, describe, expect, it, vi } from "vitest";
import { groups, kyiv, off, setupSchedulePush, TODAY, TOMORROW } from "./setup-schedule-push.ts";

afterEach(() => vi.restoreAllMocks());

/** A phone with line A on 1.1 and line B on 2.1; today has no outages. */
function phone(at = kyiv("14:00")) {
  const api = setupSchedulePush();
  api.addLine("h1", "A", ["1.1"]);
  api.addLine("h1", "B", ["2.1"]);
  api.store(TODAY, groups(), at);
  return api;
}

describe("tomorrow pushes", () => {
  it("sends the first one with all lines, then one change, then no more", async () => {
    const api = phone();
    expect(await api.run(kyiv("14:00"))).toEqual([]); // not published yet

    api.store(TOMORROW, groups({ "1.1": [off("08:00", "12:00")] }), kyiv("14:05"));
    expect(await api.run(kyiv("14:10"))).toEqual([{
      type: "tomorrow", date: TOMORROW, ttl: 9 * 3600 + 50 * 60, // until Kyiv midnight
      lines: [{ lineId: "A", periods: [off("08:00", "12:00")] }, { lineId: "B", periods: [] }],
    }]);
    expect(await api.run(kyiv("14:20"))).toEqual([]);

    // A change on a subqueue the phone does not have is not its change.
    api.store(TOMORROW, groups({ "1.1": [off("08:00", "12:00")], "3.1": [off("01:00", "02:00")] }), kyiv("14:25"));
    expect(await api.run(kyiv("14:30"))).toEqual([]);

    api.store(TOMORROW, groups({ "1.1": [off("09:00", "12:00")] }), kyiv("14:35"));
    const [changed] = await api.run(kyiv("14:40"));
    expect(changed).toMatchObject({
      type: "tomorrow_changed", date: TOMORROW, count: 2,
      lines: [{ lineId: "A", periods: [off("09:00", "12:00")] }, { lineId: "B", periods: [] }],
    });

    api.store(TOMORROW, groups({ "1.1": [off("10:00", "12:00")] }), kyiv("14:45"));
    expect(await api.run(kyiv("14:50"))).toEqual([]); // at most 2 per date
    expect(api.sent("tomorrow")).toMatchObject([{ key: TOMORROW, sent_count: 2 }]);
  });

  it("from 23:00 sends only a first push; changes then are dropped, not sent at 07:00", async () => {
    const api = phone(kyiv("23:20"));
    api.store(TOMORROW, groups({ "1.1": [off("08:00", "12:00")] }), kyiv("23:20"));
    expect((await api.run(kyiv("23:20"))).map((p) => p.type)).toEqual(["tomorrow"]);
    api.store(TOMORROW, groups({ "1.1": [off("09:00", "12:00")] }), kyiv("23:30"));
    expect(await api.run(kyiv("23:30"))).toEqual([]);
    // At 07:00 that day is today; the next one is not published.
    api.store(TOMORROW, groups({ "1.1": [off("09:00", "12:00")] }), kyiv("07:00", TOMORROW));
    expect((await api.run(kyiv("07:00", TOMORROW))).map((p) => p.type)).not.toContain("tomorrow");
  });

  it("after midnight sends the day's first push until 00:30, once", async () => {
    const api = phone(kyiv("00:10", TOMORROW));
    api.store(TOMORROW, groups({ "1.1": [off("08:00", "12:00")] }), kyiv("00:10", TOMORROW));
    expect(await api.run(kyiv("00:10", TOMORROW))).toEqual([{
      type: "tomorrow", date: TOMORROW, ttl: 23 * 3600 + 50 * 60,
      lines: [{ lineId: "A", periods: [off("08:00", "12:00")] }, { lineId: "B", periods: [] }],
    }]);
    expect(await api.run(kyiv("00:20", TOMORROW))).toEqual([]);

    const late = phone(kyiv("00:30", TOMORROW));
    late.store(TOMORROW, groups(), kyiv("00:30", TOMORROW));
    expect(await late.run(kyiv("00:30", TOMORROW))).toEqual([]);
  });

  it("sends periods null for a line whose subqueue is unknown, and nothing when stale", async () => {
    const api = phone();
    api.store(TOMORROW, groups({ "2.1": null }), kyiv("12:00")); // 2 hours old: stale
    expect(await api.run(kyiv("14:00"))).toEqual([]);
    api.store(TOMORROW, groups({ "2.1": null }), kyiv("14:00"));
    const [push] = await api.run(kyiv("14:00"));
    expect(push!.lines).toEqual([{ lineId: "A", periods: [] }, { lineId: "B", periods: null }]);
  });
});

describe("tomorrow pushes while LOE fills in", () => {
  it("waits while every line is unknown, and sends again once one becomes known", async () => {
    const api = phone();
    api.store(TOMORROW, groups({ "1.1": null, "2.1": null }), kyiv("14:00"));
    expect(await api.run(kyiv("14:00"))).toEqual([]);
    api.store(TOMORROW, groups({ "2.1": null }), kyiv("14:05"));
    expect((await api.run(kyiv("14:10")))[0]).toMatchObject({ type: "tomorrow" });
    api.store(TOMORROW, groups({}), kyiv("14:15"));
    const [filled] = await api.run(kyiv("14:20"));
    expect(filled).toMatchObject({
      type: "tomorrow_changed", lines: [{ lineId: "A", periods: [] }, { lineId: "B", periods: [] }],
    });
  });

  it("keeps the claim when the push service refuses for good, and retries on 5xx", async () => {
    const api = phone();
    api.store(TOMORROW, groups(), kyiv("14:00"));
    api.fetch.mockResolvedValueOnce(new Response(null, { status: 403 }));
    await api.run(kyiv("14:00"));
    expect(await api.run(kyiv("14:10"))).toEqual([]);
    const other = phone();
    other.store(TOMORROW, groups(), kyiv("14:00"));
    other.fetch.mockResolvedValueOnce(new Response(null, { status: 503 }));
    await other.run(kyiv("14:00"));
    expect((await other.run(kyiv("14:10")))[0]).toMatchObject({ type: "tomorrow" });
  });
});

describe("warnings", () => {
  it("warns once per outage, combining lines that start together", async () => {
    const api = phone();
    api.addLine("h1", "C", ["1.1", "2.1"]);
    api.store(TODAY, groups({
      "1.1": [off("14:20", "16:00")], "2.1": [off("14:20", "17:30"), off("20:00", "24:00")],
    }), kyiv("14:00"));
    expect(await api.run(kyiv("14:00"))).toEqual([{
      type: "warning", date: TODAY, at: "14:20", ttl: 20 * 60,
      lines: [
        { lineId: "A", until: "16:00", nextDay: false },
        { lineId: "B", until: "17:30", nextDay: false },
        { lineId: "C", until: "17:30", nextDay: false },
      ],
    }]);
    expect(await api.run(kyiv("14:10"))).toEqual([]);
    expect(api.sent("warning").map((row) => row.key).sort())
      .toEqual([`${TODAY}|A|14:20`, `${TODAY}|B|14:20`, `${TODAY}|C|14:20`]);
  });

  it("does not warn again for a moved outage, but does for a new one", async () => {
    const api = phone();
    api.store(TODAY, groups({ "1.1": [off("14:20", "16:00")] }), kyiv("14:00"));
    expect(await api.run(kyiv("14:00"))).toHaveLength(1);

    api.store(TODAY, groups({ "1.1": [off("14:30", "16:00"), off("17:00", "18:00")] }), kyiv("14:05"));
    const moved = await api.run(kyiv("14:10"));
    expect(moved.map((p) => p.type)).toEqual(["today_changed"]); // the change covers it

    api.store(TODAY, groups({ "1.1": [off("14:30", "16:00"), off("17:00", "18:00")] }), kyiv("16:40"));
    expect(await api.run(kyiv("16:40"))).toMatchObject([
      { type: "warning", at: "17:00", lines: [{ lineId: "A", until: "18:00" }] },
    ]);
  });

  it("goes out in quiet hours, across midnight, and never from an unknown schedule", async () => {
    const api = phone(kyiv("23:40"));
    api.store(TODAY, groups({ "1.1": [off("22:00", "24:00")], "2.1": null }), kyiv("23:40"));
    api.store(TOMORROW, groups({ "1.1": [off("00:00", "03:00")], "2.1": [off("00:00", "01:00")] }), kyiv("23:40"));
    // A: 22:00 to 03:00 is one outage that began before now. B: tomorrow's 00:00 outage.
    const pushes = await api.run(kyiv("23:40"));
    expect(pushes.filter((p) => p.type === "warning")).toEqual([{
      type: "warning", date: TOMORROW, at: "00:00", ttl: 20 * 60,
      lines: [{ lineId: "B", until: "01:00", nextDay: false }],
    }]);
    expect(pushes.map((p) => p.type)).toEqual(["warning", "tomorrow"]); // first one until 00:30

    const stale = phone(kyiv("12:00"));
    stale.store(TODAY, groups({ "1.1": [off("14:20", "16:00")] }), kyiv("12:00"));
    expect(await stale.run(kyiv("14:00"))).toEqual([]);
  });
});

describe("today changed", () => {
  it("stores the first sight silently, then sends changes ahead, at most 3 a day", async () => {
    const api = phone();
    api.store(TODAY, groups({ "1.1": [off("18:00", "20:00")] }), kyiv("14:00"));
    expect(await api.run(kyiv("14:00"))).toEqual([]);
    expect(api.sent("today")).toMatchObject([{ key: TODAY, sent_count: 0 }]);

    api.store(TODAY, groups({ "1.1": [off("19:00", "21:00")] }), kyiv("14:10"));
    expect(await api.run(kyiv("14:10"))).toEqual([{
      type: "today_changed", date: TODAY, count: 1, ttl: (20 - 14) * 3600 - 10 * 60, // the old period's end
      lines: [{ lineId: "A", periods: [off("19:00", "21:00")] }],
    }]);
    expect(await api.run(kyiv("14:20"))).toEqual([]);

    for (const [n, from] of [[2, "16:00"], [3, "17:00"], [3, "18:00"]] as const) {
      api.store(TODAY, groups({ "1.1": [off(from, "21:00")] }), kyiv("14:30"));
      await api.run(kyiv("14:30"));
      expect(api.sent("today")[0].sent_count).toBe(n);
    }
    expect(api.fetch).toHaveBeenCalledTimes(3);
    // Past the cap the baseline still moves, so the dropped change is not sent later.
    expect(JSON.parse(api.sent("today")[0].fingerprint)[0].periods).toEqual([off("18:00", "21:00")]);
  });

  it("ignores changes already behind now, and drops changes in quiet hours", async () => {
    const api = phone(kyiv("06:00"));
    api.store(TODAY, groups({ "1.1": [off("01:00", "02:00"), off("18:00", "20:00")] }), kyiv("06:00"));
    await api.run(kyiv("06:00"));
    api.store(TODAY, groups({ "1.1": [off("18:00", "22:00")] }), kyiv("06:20"));
    expect(await api.run(kyiv("06:20"))).toEqual([]); // quiet hours
    api.store(TODAY, groups({ "1.1": [off("18:00", "22:00")] }), kyiv("07:10"));
    expect(await api.run(kyiv("07:10"))).toEqual([]); // dropped, not sent at 07:00
    api.store(TODAY, groups({ "1.1": [off("00:00", "01:00"), off("18:00", "22:00")] }), kyiv("07:20"));
    expect(await api.run(kyiv("07:20"))).toEqual([]); // behind now
    expect(api.fetch).not.toHaveBeenCalled();
  });
});
