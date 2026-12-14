// Pure: keeping today's and tomorrow's schedule in one stored answer.
import type { ScheduleAnswer } from "@svitlomap/shared";
import type { Groups } from "../app/contracts.ts";

/** YYYY-MM-DD plus one calendar day. */
export function nextDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

/** An old stored answer has no `tomorrow`; it reads as not published. */
export function normalize(answer: ScheduleAnswer): ScheduleAnswer {
  const { tomorrow } = answer;
  const ok = tomorrow && typeof tomorrow.date === "string" && tomorrow.groups;
  return { ...answer, tomorrow: ok ? tomorrow : null };
}

/**
 * When the Kyiv date has turned and the stored tomorrow is now today, it becomes today, so a
 * phone offline over midnight keeps the schedule. Otherwise the answer as it is.
 */
export function rollToDate(answer: ScheduleAnswer | null, today: string): ScheduleAnswer | null {
  if (!answer) return null;
  const held = normalize(answer);
  if (held.date === today || held.tomorrow?.date !== today) return held;
  return {
    date: today, groups: held.tomorrow.groups, sourceUpdatedAt: held.tomorrow.sourceUpdatedAt,
    fetchedAt: held.fetchedAt, tomorrow: null,
  };
}

/** Tomorrow's groups, only when they are for the day after `today`. */
export function tomorrowGroups(answer: ScheduleAnswer | null, today: string): Groups {
  const rolled = rollToDate(answer, today);
  const { tomorrow } = rolled ?? {};
  return rolled?.date === today && tomorrow?.date === nextDate(today) ? tomorrow.groups : null;
}

/** What to keep when `next` arrives: a thinner answer never erases what is already held. */
export function mergeAnswer(held: ScheduleAnswer | null, next: ScheduleAnswer): ScheduleAnswer {
  const fresh = normalize(next);
  // The held answer first moves to the answer's day, so a held tomorrow counts as that today.
  const old = rollToDate(held, fresh.date);
  // An answer for an earlier day (an older cached copy) never replaces a newer one.
  if (old && old.date > fresh.date) return old;
  let keep = fresh;
  // Without a schedule for the day, the one already held for that day stays.
  if (!fresh.groups && old?.date === fresh.date && old.groups) keep = { ...old };
  // An answer without tomorrow (an older cached copy) does not erase a published one.
  if (!fresh.tomorrow && old?.tomorrow?.date === nextDate(keep.date)) {
    keep = { ...keep, tomorrow: old.tomorrow };
  }
  return keep;
}
