// Pure: the hours a line card shows come from the line's own city (a line saved in Вінниця shows
// Вінниця's hours while Lviv is open); the open city's when that city has no schedule here.
import type { Groups } from "../../app/contracts.ts";
import { dataCityOf } from "../../city-data/current-city.ts";
import type { CitySchedules } from "../../state/use-city-schedules.ts";
import { lineCity } from "./line-city.ts";
import type { SavedLine } from "./line-model.ts";

export interface Hours { groups: Groups; hoursDate?: string | null; tomorrow: Groups }

export function lineHours(line: Pick<SavedLine, "city">, schedules: CitySchedules, open: Hours): Hours {
  const own = schedules[dataCityOf(lineCity(line))];
  return own ? { groups: own.groups, hoursDate: own.hoursDate, tomorrow: own.tomorrow } : open;
}
