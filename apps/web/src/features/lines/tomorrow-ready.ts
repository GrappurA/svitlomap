// Pure: whether «Завтра» in «Мої місця» can be chosen. Each card shows its own city's hours, so
// the switch is on when any saved address's city has tomorrow (audit F5), not only the open city.
import type { CitySchedules } from "../../state/use-city-schedules.ts";
import { type Hours, lineHours } from "./line-hours.ts";
import type { SavedLine } from "./line-model.ts";

export const TOMORROW_NOT_PUBLISHED = "Графік на завтра ще не опубліковано";

export function tomorrowReady(
  lines: readonly Pick<SavedLine, "city">[], schedules: CitySchedules, open: Hours,
): boolean {
  if (!lines.length) return Boolean(open.tomorrow);
  return lines.some((line) => Boolean(lineHours(line, schedules, open).tomorrow));
}
