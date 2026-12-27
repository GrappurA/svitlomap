// The stored schedules schedule pushes may use: a missing or stale copy counts as unknown, so
// it can never read as "no outages".
import { DATA_CITIES, isStale, kyivDate, SUBQUEUES } from "@svitlomap/shared";
import { loadSchedule } from "../db/schedules.ts";
import { tryLoad } from "../db/try-load.ts";
import { nextDate } from "../schedule/next-date.ts";
import { mergeCityDays } from "./city-days.ts";
import type { ScheduleDays } from "./schedule-due.ts";

/** One city's days. */
export async function loadCityDays(db: D1Database, now: Date, city: string): Promise<ScheduleDays> {
  const date = kyivDate(now);
  const tomorrowDate = nextDate(date);
  const [today, tomorrow] = await Promise.all([
    tryLoad(loadSchedule(db, date, city)), tryLoad(loadSchedule(db, tomorrowDate, city)),
  ]);
  const fresh = (copy: typeof today.value) =>
    copy && !isStale(copy.fetchedAt, now) ? copy.groups : null;
  const tomorrowGroups = fresh(tomorrow.value);
  // A stale copy or a failed read says nothing about what is published.
  const held = today.value;
  const unpublished = today.failed || (held && !fresh(held)) ? []
    : SUBQUEUES.filter((subqueue) => !held?.groups[subqueue]);
  return {
    today: { date, groups: fresh(today.value) },
    tomorrow: tomorrowGroups ? { date: tomorrowDate, groups: tomorrowGroups } : null,
    unpublished: new Set(unpublished),
  };
}

/** Every city's days in one, keyed as city-days.ts says. */
export async function loadScheduleDays(db: D1Database, now: Date): Promise<ScheduleDays> {
  const cities = DATA_CITIES.map((city) => city.id);
  const days = await Promise.all(cities.map((city) => loadCityDays(db, now, city)));
  return mergeCityDays(new Map(cities.map((city, n) => [city, days[n]!])), kyivDate(now));
}
