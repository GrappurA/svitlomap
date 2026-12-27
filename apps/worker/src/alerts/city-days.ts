// Pure: schedule pushes run once for every city. VOE and LOE share the labels 1.1-6.2, so a
// line's subqueues and each city's groups are keyed "<city>:<subqueue>" (Lviv's stay bare, so
// stored baselines keep matching), and all cities' days become one ScheduleDays.
import { DEFAULT_CITY, type ScheduleGroups, type Subqueue } from "@svitlomap/shared";
import type { ScheduleDays } from "./schedule-due.ts";

export function cityKey(city: string, subqueue: Subqueue): Subqueue {
  return (city === DEFAULT_CITY ? subqueue : `${city}:${subqueue}`) as Subqueue;
}

function keyed(city: string, groups: ScheduleGroups): Record<string, unknown> {
  return Object.fromEntries(Object.entries(groups).map(([subqueue, outages]) =>
    [cityKey(city, subqueue as Subqueue), outages]));
}

/** One city's unknown day adds nothing: its keys stay missing, which reads as unknown. */
export function mergeCityDays(byCity: ReadonlyMap<string, ScheduleDays>, today: string): ScheduleDays {
  const todayGroups: Record<string, unknown> = {};
  const tomorrowGroups: Record<string, unknown> = {};
  const unpublished = new Set<string>();
  let todayKnown = false;
  let tomorrowDate: string | null = null;
  for (const [city, days] of byCity) {
    for (const subqueue of days.unpublished) unpublished.add(cityKey(city, subqueue as Subqueue));
    if (days.today.groups) {
      Object.assign(todayGroups, keyed(city, days.today.groups));
      todayKnown = true;
    }
    if (days.tomorrow?.groups) {
      Object.assign(tomorrowGroups, keyed(city, days.tomorrow.groups));
      tomorrowDate = days.tomorrow.date;
    }
  }
  return {
    today: { date: today, groups: todayKnown ? (todayGroups as ScheduleGroups) : null },
    tomorrow: tomorrowDate ? { date: tomorrowDate, groups: tomorrowGroups as ScheduleGroups } : null,
    unpublished,
  };
}
