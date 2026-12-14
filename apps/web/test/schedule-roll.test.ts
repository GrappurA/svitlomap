// Keeping today's and tomorrow's schedule: rollover at midnight, old copies, merging.
import type { ScheduleAnswer } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { linesDayFromMessage, linesDayFromSearch } from "../src/app/open-link.ts";
import {
  mergeAnswer, nextDate, normalize, rollToDate, tomorrowGroups,
} from "../src/state/schedule-roll.ts";

const groups = (from: string) => ({ "1.1": [{ from, to: "12:00" }] }) as unknown as NonNullable<ScheduleAnswer["groups"]>;
const answer = (over: Partial<ScheduleAnswer> = {}): ScheduleAnswer => ({
  date: "2026-12-14", groups: groups("08:00"), sourceUpdatedAt: "2026-12-14 07:00",
  fetchedAt: "2026-12-14T05:00:00Z", tomorrow: null, ...over,
});
const tomorrow = { date: "2026-12-15", groups: groups("10:00"), sourceUpdatedAt: "2026-12-14 22:51" };

describe("nextDate", () => {
  it("steps over month and year ends", () => {
    expect([nextDate("2026-12-14"), nextDate("2026-12-31"), nextDate("2028-02-28")])
      .toEqual(["2026-12-15", "2027-01-01", "2028-02-29"]);
  });
});

describe("old stored answers", () => {
  it("read as tomorrow not published", () => {
    const old = answer();
    delete old.tomorrow;
    expect(normalize(old).tomorrow).toBeNull();
    expect(normalize(answer({ tomorrow: { ...tomorrow, groups: null as never } })).tomorrow).toBeNull();
  });
});

describe("rollToDate", () => {
  it("turns the stored tomorrow into today when the date turns", () => {
    const rolled = rollToDate(answer({ tomorrow }), "2026-12-15")!;
    expect(rolled).toEqual({
      date: "2026-12-15", groups: tomorrow.groups, sourceUpdatedAt: "2026-12-14 22:51",
      fetchedAt: "2026-12-14T05:00:00Z", tomorrow: null,
    });
  });

  it("leaves the answer alone before the date turns or when it does not match", () => {
    expect(rollToDate(answer({ tomorrow }), "2026-12-14")!.date).toBe("2026-12-14");
    expect(rollToDate(answer({ tomorrow }), "2026-12-17")!.groups).toEqual(answer().groups);
    expect(rollToDate(null, "2026-12-15")).toBeNull();
  });

  it("gives tomorrow's groups only for the next day", () => {
    const held = answer({ tomorrow });
    expect(tomorrowGroups(held, "2026-12-14")).toBe(tomorrow.groups);
    expect(tomorrowGroups(answer(), "2026-12-14")).toBeNull();
    expect(tomorrowGroups(held, "2026-12-15")).toBeNull(); // now today, the day after not known
    expect(tomorrowGroups(held, "2026-12-16")).toBeNull();
  });
});

describe("mergeAnswer", () => {
  it("keeps the held schedule and tomorrow against a thinner answer", () => {
    const held = answer({ tomorrow });
    const kept = mergeAnswer(held, answer({ groups: null }));
    expect(kept.groups).toEqual(held.groups);
    expect(kept.tomorrow).toEqual(tomorrow);
    expect(mergeAnswer(held, answer()).tomorrow).toEqual(tomorrow);
  });

  it("takes a newer tomorrow", () => {
    const next = { ...tomorrow, groups: groups("11:00") };
    expect(mergeAnswer(answer({ tomorrow }), answer({ tomorrow: next })).tomorrow).toEqual(next);
  });

  it("rolls the held tomorrow over before a failed answer for that day", () => {
    const kept = mergeAnswer(answer({ tomorrow }), answer({ date: tomorrow.date, groups: null }));
    expect(kept.date).toBe(tomorrow.date);
    expect(kept.groups).toEqual(tomorrow.groups);
  });

  it("ignores an answer for an earlier day", () => {
    const held = answer({ date: "2026-12-15" });
    expect(mergeAnswer(held, answer({ date: "2026-12-14", groups: null }))).toEqual(held);
  });

  it("does not carry an old tomorrow into another day", () => {
    const next = answer({ date: "2026-12-16" });
    expect(mergeAnswer(answer({ tomorrow }), next).tomorrow).toBeNull();
  });
});

describe("opening «Мої лінії» on a day", () => {
  it("reads the address and the service worker's message", () => {
    expect(linesDayFromSearch("?lines=tomorrow")).toBe("tomorrow");
    expect(linesDayFromSearch("?lines=today")).toBe("today");
    expect(linesDayFromSearch("?lines=x")).toBeNull();
    expect(linesDayFromSearch("")).toBeNull();
    expect(linesDayFromMessage({ type: "svitlomap-open-lines", day: "tomorrow" })).toBe("tomorrow");
    expect(linesDayFromMessage({ type: "other", day: "today" })).toBeNull();
    expect(linesDayFromMessage(null)).toBeNull();
  });
});
