// Old hours: keeping the last known schedule, picking today's hours, the status line, tag, support link.
import type { ScheduleAnswer } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { barText, notPublishedToday, oldHoursNearby, oldHoursTag, updatedText } from "../src/app/schedule-bar-text.ts";
import { SUPPORT_URL, supportLink } from "../src/features/about/about-text.ts";
import { daysBetween, hoursForToday, updatedStamp } from "../src/state/hours-for-today.ts";
import { type LastHours, mergeLastHours } from "../src/state/last-hours-store.ts";

const groups = (from: string) => ({ "1.1": [{ from, to: "12:00" }] }) as unknown as NonNullable<ScheduleAnswer["groups"]>;
const answer = (over: Partial<ScheduleAnswer> = {}): ScheduleAnswer => ({
  date: "2026-12-19", groups: groups("08:00"), sourceUpdatedAt: "2026-12-19 07:05",
  fetchedAt: "2026-12-19T05:10:00Z", tomorrow: null, ...over,
});
const last = (date: string): LastHours => ({
  date, groups: groups("09:00"), sourceUpdatedAt: `${date} 14:20`, fetchedAt: `${date}T12:30:00Z`,
});
const TODAY = "2026-12-19";

describe("mergeLastHours", () => {
  it("keeps today's hours of an answer", () => {
    expect(mergeLastHours(null, answer())?.date).toBe(TODAY);
  });
  it("a newer answer without hours does not erase old hours", () => {
    const held = last("2026-12-18");
    expect(mergeLastHours(held, answer({ groups: null }))).toBe(held);
  });
  it("saves a published tomorrow, the newest date wins", () => {
    const withTomorrow = answer({ tomorrow: { date: "2026-12-20", groups: groups("10:00"), sourceUpdatedAt: "2026-12-19 22:00" } });
    const kept = mergeLastHours(last("2026-12-18"), withTomorrow);
    expect(kept?.date).toBe("2026-12-20");
    expect(kept?.sourceUpdatedAt).toBe("2026-12-19 22:00");
  });
  it("an older answer does not replace newer hours", () => {
    const held = last("2026-12-19");
    expect(mergeLastHours(held, answer({ date: "2026-12-17" }))).toBe(held);
  });
});

describe("hoursForToday", () => {
  it("today's own hours win and are not marked old", () => {
    const got = hoursForToday(answer(), last("2026-12-18"), TODAY);
    expect(got.hoursDate).toBeNull();
    expect(got.groups).toEqual(answer().groups);
    expect(got.updatedAt).toBe("2026-12-19 07:05");
  });
  it.each([["2026-12-18", 1], ["2026-12-17", 2], ["2026-12-16", 3]])("uses hours from %s", (date) => {
    const got = hoursForToday(answer({ groups: null }), last(date), TODAY);
    expect(got.hoursDate).toBe(date);
    expect(got.groups).not.toBeNull();
    expect(got.updatedAt).toBe(`${date} 14:20`);
  });
  it("four days old is unknown", () => {
    expect(hoursForToday(answer({ groups: null }), last("2026-12-15"), TODAY))
      .toEqual({ groups: null, hoursDate: null, updatedAt: null });
  });
  it("hours saved for tomorrow are not today's before their day", () => {
    expect(hoursForToday(null, last("2026-12-20"), TODAY).groups).toBeNull();
  });
  it("hours saved for today count as today's", () => {
    const got = hoursForToday(answer({ groups: null }), last(TODAY), TODAY);
    expect(got.hoursDate).toBeNull();
    expect(got.groups).not.toBeNull();
  });
  it("counts Kyiv calendar days across a month end and at midnight", () => {
    expect(daysBetween("2026-11-30", "2026-12-02")).toBe(2);
    expect(hoursForToday(null, last("2026-12-31"), "2027-01-03").hoursDate).toBe("2026-12-31");
    expect(hoursForToday(null, last("2026-12-31"), "2027-01-04").groups).toBeNull();
  });
  it("falls back to our check time, in Kyiv time, when LOE gave none", () => {
    expect(updatedStamp(null, "2026-12-19T12:20:00Z")).toBe("2026-12-19 14:20");
    expect(updatedStamp(null, null)).toBeNull();
  });
});

describe("status line text", () => {
  const base = { hasHours: true, hoursDate: null, updatedAt: "2026-12-19 14:20", offline: false, stale: false, today: TODAY };
  it("shows LOE's time, with the date when it is not today", () => {
    expect(updatedText("2026-12-19 14:20", TODAY)).toBe("Оновлено о 14:20");
    expect(updatedText("2026-12-18 14:20", TODAY)).toBe("Оновлено 18 груд. о 14:20");
  });
  it("today's hours: no banner, mild warning only when stale", () => {
    expect(barText(base)).toEqual({ banner: null, line: "Оновлено о 14:20 · Джерело: ЛОЕ", warning: null });
    expect(barText({ ...base, stale: true, offline: true }).warning).toBe("дані можуть бути застарілими");
    expect(barText({ ...base, offline: true }).line).toContain("офлайн");
  });
  it("old hours: banner names the date, offline goes into it, no mild warning", () => {
    const text = barText({ ...base, hoursDate: "2026-12-18", updatedAt: "2026-12-18 14:20", offline: true, stale: true });
    expect(text.banner).toBe("⚠ Графік за 18 грудня — може не збігатися з сьогоднішнім · офлайн");
    expect(text.line).toBe("Оновлено 18 груд. о 14:20 · Джерело: ЛОЕ");
    expect(text.warning).toBeNull();
    expect(barText({ ...base, hoursDate: "2026-12-18" }).banner).not.toContain("офлайн");
  });
  it("no hours at all", () => {
    expect(barText({ ...base, hasHours: false, updatedAt: null }).line).toBe("Графік на сьогодні невідомий · Джерело: ЛОЕ");
  });
});

describe("old hours tag", () => {
  it("names the day as dd.mm", () => {
    expect(oldHoursTag("2026-12-08")).toBe("за графіком 08.12");
    expect(oldHoursNearby("2026-12-18")).toContain("18.12");
  });
});

describe("support link", () => {
  it("is the monobank jar and shows", () => {
    expect(SUPPORT_URL).toBe("https://send.monobank.ua/jar/APv9NzLv6b");
    expect(supportLink()).toBe(SUPPORT_URL);
  });
  it("is hidden while the address is empty", () => {
    expect(supportLink("")).toBeNull();
    expect(supportLink("  ")).toBeNull();
  });
  it("shows a web address and nothing else", () => {
    expect(supportLink(" https://send.monobank.ua/jar/abc ")).toBe("https://send.monobank.ua/jar/abc");
    expect(supportLink("javascript:alert(1)")).toBeNull();
  });
});

describe("the line when LOE published nothing", () => {
  const WORDS = "ЛОЕ не опублікувало графік на сьогодні · Джерело: ЛОЕ";
  const base = {
    hasHours: false, hoursDate: null, updatedAt: null, offline: false, stale: false,
    today: TODAY, notPublished: true,
  };
  it("says so without any saved hours", () => {
    expect(barText(base)).toEqual({ banner: null, line: WORDS, warning: null });
  });
  it("keeps the old-hours banner and says so under it", () => {
    const got = barText({ ...base, hasHours: true, hoursDate: "2026-12-18", updatedAt: "2026-12-18 14:20" });
    expect(got.banner).toContain("18 грудня");
    expect(got.line).toBe(WORDS);
  });
  it("leaves today's own hours alone", () => {
    const got = barText({ ...base, hasHours: true, updatedAt: `${TODAY} 07:05` });
    expect(got.line).toBe("Оновлено о 07:05 · Джерело: ЛОЕ");
  });
  it("does not carry yesterday's stored answer into today", () => {
    const stored = answer({ date: "2026-12-18", groups: null, notPublished: true });
    expect(notPublishedToday(stored, TODAY)).toBe(false);
    expect(notPublishedToday(answer({ groups: null, notPublished: true }), TODAY)).toBe(true);
    expect(notPublishedToday(null, TODAY)).toBe(false);
  });
});
