// The stored schedules schedule pushes may use: a missing or stale copy counts as unknown, so
// it can never read as "no outages".
import { isStale, kyivDate } from "@svitlomap/shared";
import { loadSchedule } from "../db/schedules.ts";
import { tryLoad } from "../db/try-load.ts";
import { nextDate } from "../schedule/next-date.ts";
import type { ScheduleDays } from "./schedule-due.ts";

export async function loadScheduleDays(db: D1Database, now: Date): Promise<ScheduleDays> {
  const date = kyivDate(now);
  const tomorrowDate = nextDate(date);
  const [today, tomorrow] = await Promise.all([
    tryLoad(loadSchedule(db, date)), tryLoad(loadSchedule(db, tomorrowDate)),
  ]);
  const fresh = (copy: typeof today.value) =>
    copy && !isStale(copy.fetchedAt, now) ? copy.groups : null;
  const tomorrowGroups = fresh(tomorrow.value);
  return {
    today: { date, groups: fresh(today.value) },
    tomorrow: tomorrowGroups ? { date: tomorrowDate, groups: tomorrowGroups } : null,
  };
}
