// The last schedule received (both days), kept on the phone for offline use, one per city.
import { DEFAULT_CITY, type ScheduleAnswer } from "@svitlomap/shared";
import { normalize } from "./schedule-roll.ts";

const KEY = "svitlomap.schedule";

/** Lviv keeps the key it had before several cities, so phones keep their copy. */
export const cityStorageKey = (key: string, city: string): string =>
  city === DEFAULT_CITY ? key : `${key}.${city}`;

export function readSchedule(city = DEFAULT_CITY): ScheduleAnswer | null {
  try {
    const stored = JSON.parse(localStorage.getItem(cityStorageKey(KEY, city)) ?? "null") as ScheduleAnswer | null;
    return stored && typeof stored.date === "string" ? normalize(stored) : null;
  } catch {
    return null;
  }
}

export function writeSchedule(answer: ScheduleAnswer, city = DEFAULT_CITY): void {
  try {
    localStorage.setItem(cityStorageKey(KEY, city), JSON.stringify(answer));
  } catch {
    // Full or blocked storage only costs the offline copy.
  }
}
