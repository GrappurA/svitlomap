// Every city's schedule hook, in the fixed order of DATA_CITIES (so the hooks never change
// between renders). Only the cities in `needed` fetch: the open one and those of saved lines.
import { DATA_CITIES, DEFAULT_CITY } from "@svitlomap/shared";
import { type CitySchedule, useSchedule } from "./use-schedule.ts";

export type CitySchedules = Readonly<Record<string, CitySchedule>>;

export function useCitySchedules(now: Date, needed: ReadonlySet<string>): CitySchedules {
  const all: Record<string, CitySchedule> = {};
  for (const city of DATA_CITIES) {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- DATA_CITIES is a constant list
    all[city.id] = useSchedule(now, city.id, needed.has(city.id));
  }
  return all;
}

/** A city's schedule; Lviv's for a city with no data of its own. */
export const scheduleOf = (all: CitySchedules, city: string): CitySchedule =>
  all[city] ?? all[DEFAULT_CITY]!;
