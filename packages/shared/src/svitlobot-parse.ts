// Pure reader of one Svitlobot timetable file (one subqueue, one week; docs/data-sources.md).
// slots: 24 hours, 0 power, 1 off, 2 off the first half hour, 3 off the second; null not published.
// Anything not understood is null (unknown).
import { DAY_SLOTS, maskOutages } from "./hour-slots.ts";
import { KYIV_ZONE } from "./kyiv.ts";
import type { ScheduleGroups } from "./schedule-parse.ts";
import { SUBQUEUES } from "./subqueues.ts";
import type { Outage, Subqueue } from "./types.ts";

export interface SvitlobotFile {
  group: Subqueue;
  sourceUpdatedAt: string | null;  // as given, ISO 8601 with offset
  days: Map<string, Outage[] | null>;  // YYYY-MM-DD; absent means not in this week's file
}

const HALVES: Record<number, [boolean, boolean]> = {
  0: [false, false], 1: [true, true], 2: [true, false], 3: [false, true],
};

/** Outages for one day's slots, or null when the slots are missing or not understood. */
export function slotsOutages(slots: unknown): Outage[] | null {
  if (!Array.isArray(slots) || slots.length !== 24) return null;
  const mask = new Array<boolean>(DAY_SLOTS).fill(false);
  for (let hour = 0; hour < 24; hour++) {
    const halves = HALVES[slots[hour] as number];
    if (!halves || !Number.isInteger(slots[hour])) return null;
    [mask[2 * hour], mask[2 * hour + 1]] = halves;
  }
  return maskOutages(mask);
}

/**
 * The file's days, or null when it is not a timetable for the expected subqueue. `name`: what the
 * file calls it («8» in a city that counts groups).
 */
export function parseSvitlobot(
  json: unknown, group: Subqueue, name: string = group,
): SvitlobotFile | null {
  const file = json as { group?: unknown; source_updated_at?: unknown; days?: unknown } | null;
  if (file?.group !== name || !Array.isArray(file.days)) return null;
  const days = new Map<string, Outage[] | null>();
  for (const day of file.days as { date?: unknown; slots?: unknown }[]) {
    if (typeof day?.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day.date)) continue;
    days.set(day.date, slotsOutages(day.slots));
  }
  const updated = file.source_updated_at;
  return { group, sourceUpdatedAt: typeof updated === "string" ? updated : null, days };
}

/** One day across the 12 files: a subqueue whose file lacks the day is null. */
export function svitlobotGroups(files: readonly SvitlobotFile[], date: string): ScheduleGroups {
  const groups = Object.fromEntries(SUBQUEUES.map((g) => [g, null])) as ScheduleGroups;
  for (const file of files) groups[file.group] = file.days.get(date) ?? null;
  return groups;
}

/** The newest source_updated_at of the files (they share one offset), or null. */
export function svitlobotUpdatedAt(files: readonly SvitlobotFile[]): string | null {
  const times = files.map((f) => f.sourceUpdatedAt).filter((t): t is string => t !== null);
  return times.length ? times.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a)) : null;
}

/** An ISO time with offset as "YYYY-MM-DD HH:MM" in Kyiv (the app's «Оновлено о» form), or null. */
export function kyivStamp(iso: string | null): string | null {
  const time = iso === null ? NaN : Date.parse(iso);
  if (Number.isNaN(time)) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: KYIV_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
    minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(time)).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}
