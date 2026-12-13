// Conservative parser of OSM opening_hours. Anything not understood with certainty is "unknown".
import { kyivDate, kyivMinutes } from "@svitlomap/shared";

export type OpenState = "open" | "closed" | "unknown";

/** Minutes from the day's midnight; an end over 1440 runs into the next day. */
type Interval = [number, number];
/** Intervals per weekday, Monday first. */
export type Week = Interval[][];
export interface WeekMoment { day: number; minutes: number }

const DAY = 1440;
const NAMES = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
// A comma after a time or "off" and before a day name starts an additional rule.
const ADDITIONAL = /(?<=\d|off|closed)\s*,\s*(?=Mo|Tu|We|Th|Fr|Sa|Su|PH)/;

function parseDays(selector: string): number[] | null {
  const days = new Set<number>();
  let holidays = false;
  for (const item of selector.split(",").map((part) => part.trim())) {
    if (item === "PH") {
      holidays = true;
      continue;
    }
    const match = /^([A-Z][a-z])(?:\s*-\s*([A-Z][a-z]))?$/.exec(item);
    if (!match) return null;
    const first = NAMES.indexOf(match[1]!);
    const last = match[2] ? NAMES.indexOf(match[2]) : first;
    if (first < 0 || last < 0) return null;
    for (let day = first; ; day = (day + 1) % 7) {
      days.add(day);
      if (day === last) break;
    }
  }
  // We do not know which dates are holidays: "PH" is safe only next to all seven days.
  if (!days.size || (holidays && days.size < 7)) return null;
  return [...days];
}

function parseInterval(text: string): Interval | null {
  const match = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const [h1, m1, h2, m2] = match.slice(1).map(Number) as [number, number, number, number];
  if (h1 > 23 || m1 > 59 || m2 > 59 || h2 > 24 || (h2 === 24 && m2 > 0)) return null;
  const start = h1 * 60 + m1;
  const end = h2 * 60 + m2;
  if (start === end) return null;
  return [start, end < start ? end + DAY : end];
}

function parseRule(rule: string): { days: number[]; intervals: Interval[] } | null {
  const match = /^([A-Za-z,\s-]*?)\s*(off|closed|\d[\d:,\s-]*)$/.exec(rule.trim());
  if (!match) return null;
  const selector = match[1]!.trim();
  const body = match[2]!.trim();
  const days = selector ? parseDays(selector) : EVERY_DAY;
  if (!days) return null;
  if (body === "off" || body === "closed") return selector ? { days, intervals: [] } : null;
  const intervals = body.split(",").map(parseInterval);
  if (intervals.some((interval) => interval === null)) return null;
  return { days, intervals: intervals as Interval[] };
}

/** null: not a form this parser is sure of. */
export function parseOpeningHours(text: string): Week | null {
  const value = text.trim();
  if (value === "24/7") return EVERY_DAY.map(() => [[0, DAY]]);
  if (value === "off" || value === "closed") return EVERY_DAY.map(() => []);
  const week: Week = EVERY_DAY.map(() => []);
  const assigned = new Set<number>();
  const groups = value.split(";").map((group) => group.trim()).filter(Boolean);
  if (!groups.length) return null;
  for (const group of groups) {
    for (const [index, part] of group.split(ADDITIONAL).entries()) {
      const rule = parseRule(part);
      if (!rule) return null;
      // An additional rule repeating a day may have been meant to replace it: not certain.
      if (index > 0 && rule.days.some((day) => assigned.has(day))) return null;
      for (const day of rule.days) {
        week[day] = rule.intervals;
        assigned.add(day);
      }
    }
  }
  return week;
}

export function kyivMoment(now: Date): WeekMoment {
  const sundayFirst = new Date(`${kyivDate(now)}T00:00:00Z`).getUTCDay();
  return { day: (sundayFirst + 6) % 7, minutes: kyivMinutes(now) };
}

export function openState(hours: string | null, at: WeekMoment): OpenState {
  const week = hours ? parseOpeningHours(hours) : null;
  if (!week) return "unknown";
  const today = week[at.day]!.some(([from, to]) => from <= at.minutes && at.minutes < to);
  const overnight = week[(at.day + 6) % 7]!.some(([, to]) => at.minutes + DAY < to);
  return today || overnight ? "open" : "closed";
}
