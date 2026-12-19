// Pure: which hours colour the map today. Today's when known, else the last known ones up to
// three Kyiv days old.
import { KYIV_ZONE, type ScheduleAnswer } from "@svitlomap/shared";
import type { Groups } from "../app/contracts.ts";
import type { LastHours } from "./last-hours-store.ts";

export const MAX_OLD_DAYS = 3;

export interface HoursForToday {
  groups: Groups;
  hoursDate: string | null;   // the day of old hours; null when the hours are today's (or none)
  updatedAt: string | null;   // "YYYY-MM-DD HH:MM" Kyiv: LOE's time, else our last check
}

const stamp = new Intl.DateTimeFormat("sv-SE", {
  timeZone: KYIV_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit",
});

/** "YYYY-MM-DD HH:MM" Kyiv. LOE's time when it gave one, otherwise when we last checked. */
export function updatedStamp(source: string | null, fetchedAt: string | null): string | null {
  if (source) return source;
  const at = fetchedAt ? new Date(fetchedAt) : null;
  return at && !Number.isNaN(at.getTime()) ? stamp.format(at) : null;
}

/** Whole days from `from` to `to` (both YYYY-MM-DD). */
export function daysBetween(from: string, to: string): number {
  const ms = (date: string) => {
    const [y, m, d] = date.split("-").map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

export function hoursForToday(
  answer: ScheduleAnswer | null, last: LastHours | null, today: string,
): HoursForToday {
  if (answer?.date === today && answer.groups) {
    return {
      groups: answer.groups, hoursDate: null,
      updatedAt: updatedStamp(answer.sourceUpdatedAt, answer.fetchedAt),
    };
  }
  if (last) {
    const age = daysBetween(last.date, today);
    if (age === 0 || (age >= 1 && age <= MAX_OLD_DAYS)) {
      return {
        groups: last.groups, hoursDate: age === 0 ? null : last.date,
        updatedAt: updatedStamp(last.sourceUpdatedAt, last.fetchedAt),
      };
    }
  }
  return { groups: null, hoursDate: null, updatedAt: null };
}
