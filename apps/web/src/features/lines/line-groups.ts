// Pure: the saved lines of «Мої місця» under their cities (docs/places-by-city-plan.md).
import { type City, cityById } from "@svitlomap/shared";
import { lineCity } from "./line-city.ts";
import type { SavedLine } from "./line-model.ts";

export interface CityLines {
  id: string;
  name: string;
  /** Another city the person can open; false for the open one and for a hidden or unknown one. */
  canOpen: boolean;
  lines: SavedLine[];
}

/**
 * The open city first, then the others as in `active`, then cities hidden on this phone.
 * Every line is in exactly one group, in the order of saving; a city without lines has none.
 */
export function groupLines(
  lines: readonly SavedLine[], open: string, active: readonly City[],
): CityLines[] {
  const order = [...new Set([open, ...active.map((city) => city.id), ...lines.map(lineCity)])];
  return order
    .map((id) => ({
      id,
      name: cityById(id)?.name ?? "Інше місто",
      canOpen: id !== open && active.some((city) => city.id === id),
      lines: lines.filter((line) => lineCity(line) === id),
    }))
    .filter((group) => group.lines.length > 0);
}
