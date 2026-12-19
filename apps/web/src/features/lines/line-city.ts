// Pure: which city a saved line belongs to, and what its card says about it.
import { type City, DEFAULT_CITY } from "@svitlomap/shared";
import type { SavedLine } from "./line-model.ts";

/** Lines saved before several cities have no city: they are Lviv's. */
export const lineCity = (line: Pick<SavedLine, "city">): string => line.city ?? DEFAULT_CITY;

/**
 * The city name shown on a card; null while only one city counts (nothing to tell apart).
 * `other`: the line is in a city that is not open, so a tap opens that city.
 */
export function cityTag(
  line: Pick<SavedLine, "city">, open: string, active: readonly City[],
): { name: string; other: boolean; id: string } | null {
  if (active.length < 2) return null;
  const id = lineCity(line);
  const city = active.find((candidate) => candidate.id === id);
  return city ? { name: city.name, other: id !== open, id } : null;
}
