import { describe, expect, it, vi } from "vitest";
import {
  changedLines, changeExpiry, dueWarnings, isQuietHours, joinPeriods, kyivEpoch, linePeriods,
  periodsAfter, phonePeriods, type ScheduleGroups, SUBQUEUES,
} from "../src/index.ts";
import type { Outage } from "../src/index.ts";

// Kyiv is UTC+2 in December.
const kyiv = (time: string, day = "2026-12-15") => new Date(`${day}T${time}:00+02:00`);
const p = (from: string, to: string): Outage => ({ from, to });

function groups(set: Partial<ScheduleGroups>): ScheduleGroups {
  return Object.fromEntries(SUBQUEUES.map((s) => [s, set[s] ?? []])) as ScheduleGroups;
}

describe("periods", () => {
  it("joins touching and overlapping periods in order", () => {
    expect(joinPeriods([p("14:00", "16:00"), p("08:00", "10:00"), p("10:00", "12:00"), p("15:00", "17:00")]))
      .toEqual([p("08:00", "12:00"), p("14:00", "17:00")]);
  });

  it("takes the union of a line's subqueues, unknown if any is unknown", () => {
    const g = groups({ "1.1": [p("08:00", "10:00")], "1.2": [p("09:00", "11:00")] });
    expect(linePeriods(g, ["1.1", "1.2"])).toEqual([p("08:00", "11:00")]);
    expect(linePeriods({ ...g, "1.2": null }, ["1.1", "1.2"])).toBeNull();
    expect(linePeriods(null, ["1.1"])).toBeNull();
  });

  it("cuts a running period at the given minute and drops ended ones", () => {
    expect(periodsAfter([p("08:00", "10:00"), p("12:00", "14:00")], 13 * 60))
      .toEqual([p("13:00", "14:00")]);
  });
});

describe("isQuietHours", () => {
  it("is quiet from 23:00 to 07:00 Kyiv", () => {
    expect(isQuietHours(kyiv("22:59"))).toBe(false);
    expect(isQuietHours(kyiv("23:00"))).toBe(true);
    expect(isQuietHours(kyiv("06:59"))).toBe(true);
    expect(isQuietHours(kyiv("07:00"))).toBe(false);
  });
});

describe("kyivEpoch", () => {
  it("counts minutes from Kyiv midnight, tomorrow past 1440", () => {
    const now = new Date(kyiv("13:30").getTime() + 45_000);
    expect(kyivEpoch(now, 14 * 60)).toBe(kyiv("14:00").getTime());
    expect(kyivEpoch(now, 1440 + 60)).toBe(kyiv("01:00", "2026-12-16").getTime());
  });

  it.each([
    // The clock goes 03:00 to 04:00: 02:59 is UTC+2, 04:00 is UTC+3.
    ["2026-03-28T10:00:00Z", 1440 + 179, "2026-03-29T00:59:00Z"],
    ["2026-03-28T10:00:00Z", 1440 + 240, "2026-03-29T01:00:00Z"],
    ["2026-03-29T10:00:00Z", 179, "2026-03-29T00:59:00Z"],
    ["2026-03-29T10:00:00Z", 240, "2026-03-29T01:00:00Z"],
    // The clock goes 04:00 back to 03:00: 02:59 is UTC+3, 04:00 is UTC+2.
    ["2026-10-24T10:00:00Z", 1440 + 179, "2026-10-24T23:59:00Z"],
    ["2026-10-24T10:00:00Z", 1440 + 240, "2026-10-25T02:00:00Z"],
    ["2026-10-25T10:00:00Z", 179, "2026-10-24T23:59:00Z"],
    ["2026-10-25T10:00:00Z", 240, "2026-10-25T02:00:00Z"],
  ])("is right around clock changes: from %s, minute %i", (now, minute, expected) => {
    expect(new Date(kyivEpoch(new Date(now), minute)).toISOString())
      .toBe(new Date(expected).toISOString());
  });

  it("does not format a date again for the same moment and hours", () => {
    const now = kyiv("13:30");
    const all = () => Array.from({ length: 2880 }, (_, minute) => kyivEpoch(now, minute));
    const first = all();
    const formatted = vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
    expect(all()).toEqual(first);
    expect(formatted).not.toHaveBeenCalled();
    formatted.mockRestore();
  });
});

describe("changedLines", () => {
  const before = [
    { lineId: "home", periods: [p("08:00", "10:00"), p("16:00", "20:00")] },
    { lineId: "work", periods: [p("12:00", "14:00")] },
  ];

  it("reports a line whose periods ahead moved, with periods from now on", () => {
    const after = [{ ...before[0]!, periods: [p("08:00", "10:00"), p("17:00", "21:00")] }, before[1]!];
    expect(changedLines(before, after, 12 * 60 + 30)).toEqual([
      { lineId: "home", periods: [p("17:00", "21:00")] },
    ]);
  });

  it("ignores changes already behind, and a running period cut at now", () => {
    const after = [{ ...before[0]!, periods: [p("07:00", "10:00"), p("16:00", "20:00")] }, before[1]!];
    expect(changedLines(before, after, 11 * 60)).toEqual([]);
    expect(changedLines(before, before, 13 * 60)).toEqual([]);
  });

  it("sees a running period's end moving", () => {
    const after = [before[0]!, { lineId: "work", periods: [p("12:00", "15:00")] }];
    expect(changedLines(before, after, 13 * 60)).toEqual([{ lineId: "work", periods: [p("13:00", "15:00")] }]);
  });

  it("does not treat a new or unknown line as a change", () => {
    const after = [...before, { lineId: "new", periods: [p("09:00", "10:00")] }];
    expect(changedLines(before, after, 0)).toEqual([]);
    expect(changedLines(before, [{ lineId: "home", periods: null }], 0)).toEqual([]);
  });

  it("expires at the end of the first changed period, old or new", () => {
    const now = kyiv("12:30");
    const after = [{ lineId: "home", periods: [p("15:00", "17:00")] }];
    expect(changeExpiry(before, after, now)).toBe(kyiv("17:00").getTime());
    expect(changeExpiry(before, [{ lineId: "home", periods: [p("18:00", "23:00")] }], now))
      .toBe(kyiv("20:00").getTime());
  });
});

describe("dueWarnings", () => {
  const lines = [{ lineId: "home", subqueues: ["1.1" as const] }, { lineId: "work", subqueues: ["2.1" as const] }];
  const today = (g: Partial<ScheduleGroups>) => ({ date: "2026-12-15", groups: groups(g) });

  it("warns 20 to 30 minutes ahead, one push for lines starting together", () => {
    const day = today({ "1.1": [p("14:00", "17:30")], "2.1": [p("14:00", "16:00")] });
    expect(dueWarnings(lines, day, null, [], kyiv("13:29"))).toEqual([]);
    const [due, ...rest] = dueWarnings(lines, day, null, [], kyiv("13:30"));
    expect(rest).toEqual([]);
    expect(due).toMatchObject({
      start: kyiv("14:00").getTime(), date: "2026-12-15", at: "14:00",
      lines: [
        { lineId: "home", until: "17:30", nextDay: false },
        { lineId: "work", until: "16:00", nextDay: false },
      ],
    });
    expect(dueWarnings(lines, day, null, [], kyiv("14:00"))).toEqual([]);
  });

  it("gives separate pushes for different start times", () => {
    const day = today({ "1.1": [p("14:00", "15:00")], "2.1": [p("14:10", "16:00")] });
    expect(dueWarnings(lines, day, null, [], kyiv("13:45")).map((d) => d.at)).toEqual(["14:00", "14:10"]);
  });

  it("skips an outage already warned, also when it moved", () => {
    const day = today({ "1.1": [p("14:20", "17:00")] });
    const warned = [{ lineId: "home", from: kyiv("14:00").getTime(), to: kyiv("17:00").getTime() }];
    expect(dueWarnings(lines, day, null, warned, kyiv("13:55"))).toEqual([]);
    const other = [{ lineId: "home", from: kyiv("08:00").getTime(), to: kyiv("10:00").getTime() }];
    expect(dueWarnings(lines, day, null, other, kyiv("13:55"))).toHaveLength(1);
  });

  it("looks past midnight: the real end, and an outage starting at 00:00", () => {
    const day = today({ "1.1": [p("23:45", "24:00")] });
    const next = { date: "2026-12-16", groups: groups({ "1.1": [p("00:00", "03:00")], "2.1": [p("00:00", "02:00")] }) };
    const due = dueWarnings(lines, day, next, [], kyiv("23:35"));
    expect(due.map((d) => [d.date, d.at, d.lines])).toEqual([
      ["2026-12-15", "23:45", [expect.objectContaining({ lineId: "home", until: "03:00", nextDay: true })]],
      ["2026-12-16", "00:00", [expect.objectContaining({ lineId: "work", until: "02:00", nextDay: false })]],
    ]);
  });

  it("keeps real time on the spring daylight-saving night", () => {
    // 2027-03-28: Kyiv clocks go from 03:00 to 04:00. At 02:50 (00:50 UTC) 04:00 is 10 minutes off.
    const now = new Date("2027-03-28T00:50:00Z");
    const day = { date: "2027-03-28", groups: groups({ "1.1": [p("04:00", "06:00")] }) };
    const [due] = dueWarnings(lines, day, null, [], now);
    expect(due).toMatchObject({ start: Date.parse("2027-03-28T01:00:00Z"), at: "04:00" });
    expect(due!.lines[0]!.end).toBe(Date.parse("2027-03-28T03:00:00Z"));
  });

  it("skips lines with an unknown schedule", () => {
    const day = { date: "2026-12-15", groups: { ...groups({}), "1.1": null } };
    expect(dueWarnings(lines, day, null, [], kyiv("13:30"))).toEqual([]);
  });

  it("lists each line's periods for a phone", () => {
    expect(phonePeriods(lines, groups({ "1.1": [p("01:00", "02:00")] }))).toEqual([
      { lineId: "home", periods: [p("01:00", "02:00")] },
      { lineId: "work", periods: [] },
    ]);
  });
});
