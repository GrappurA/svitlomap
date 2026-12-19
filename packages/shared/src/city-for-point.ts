// Pure: which city a point is in, and the cities by distance for the picker.
import type { AreaBox, City } from "./cities.ts";
import { distanceM, type Point } from "./geo.ts";

export function inArea({ lat, lon }: Point, area: AreaBox): boolean {
  return lat >= area.minLat && lat <= area.maxLat && lon >= area.minLon && lon <= area.maxLon;
}

/** The city whose area holds the point, else null (outside all areas). */
export function cityForPoint(point: Point, cities: readonly City[]): City | null {
  return cities.find((city) => city.areas.some((area) => inArea(point, area))) ?? null;
}

/** Nearest centre first; the list's own order when there is no point. */
export function citiesByDistance(point: Point | null, cities: readonly City[]): City[] {
  if (!point) return [...cities];
  return cities
    .map((city) => ({ city, metres: distanceM(point, city.center) }))
    .sort((a, b) => a.metres - b.metres)
    .map(({ city }) => city);
}
