// Pure reader of Прикарпаттяобленерго's own hours feed, one answer per subqueue
// (docs/frankivsk-official-hours-plan.md). Anything not understood is null (unknown), never «no outages».
import { clock, isoDate, type ScheduleGroups } from "./schedule-parse.ts";
import { SUBQUEUES } from "./subqueues.ts";
import type { Outage, Subqueue } from "./types.ts";

export interface OeifDay {
  outages: Outage[] | null;  // [] is a published day without outages
  updatedAt: string | null;  // "YYYY-MM-DD HH:MM" Kyiv
}

export interface OeifAnswer {
  group: Subqueue;
  days: Map<string, OeifDay>;  // YYYY-MM-DD; absent means not published
}

const OFF = 1; // the only `status` seen so far

function readOutages(value: unknown): Outage[] | null {
  if (!Array.isArray(value)) return null;
  const outages: Outage[] = [];
  for (const item of value as Record<string, unknown>[]) {
    const { from, to, status, shutdownHours } = item ?? {};
    if (status !== OFF || typeof from !== "string" || typeof to !== "string") return null;
    if (!/^\d{1,2}:\d{2}$/.test(from) || !/^\d{1,2}:\d{2}$/.test(to)) return null;
    if (shutdownHours !== `${from}-${to}`) return null; // the feed says the hours twice
    const start = clock(from);
    let end = clock(to);
    if (end === "00:00") end = "24:00"; // an outage that lasts to the end of the day
    if (start === null || end === null || start >= end) return null;
    outages.push({ from: start, to: end });
  }
  return outages.sort((a, b) => a.from.localeCompare(b.from));
}

/** "21.12.2026 20:35" to "2026-12-21 20:35", or null. */
function readStamp(value: unknown): string | null {
  const match = typeof value === "string" ? /^(\d{2}\.\d{2}\.\d{4}) (\d{2}:\d{2})$/.exec(value) : null;
  const date = match && isoDate(match[1]!);
  const time = match && clock(match[2]!);
  return date && time ? `${date} ${time}` : null;
}

/** The answer's days, or null when it is not a list of days. An empty list is an answer with no days. */
export function parseOeif(json: unknown, group: Subqueue): OeifAnswer | null {
  if (!Array.isArray(json)) return null;
  const days = new Map<string, OeifDay>();
  for (const item of json as Record<string, unknown>[]) {
    const text = item?.eventDate;
    const date = typeof text === "string" && /^\d{2}\.\d{2}\.\d{4}$/.test(text) ? isoDate(text) : null;
    if (!date) return null;
    const queues = item.queues as Record<string, unknown> | null | undefined;
    const outages = days.has(date) ? null : readOutages(queues?.[group]); // the same day twice: unknown
    days.set(date, { outages, updatedAt: readStamp(item.createdAt) });
  }
  return { group, days };
}

/** One day across the 12 answers: a subqueue whose answer lacks the day is null. */
export function oeifGroups(answers: readonly OeifAnswer[], date: string): ScheduleGroups {
  const groups = Object.fromEntries(SUBQUEUES.map((g) => [g, null])) as ScheduleGroups;
  for (const { group, days } of answers) groups[group] = days.get(date)?.outages ?? null;
  return groups;
}

/** The newest time given for the day, or null. */
export function oeifUpdatedAt(answers: readonly OeifAnswer[], date: string): string | null {
  const times = answers.map((a) => a.days.get(date)?.updatedAt).filter((t): t is string => !!t);
  return times.sort().at(-1) ?? null;
}
