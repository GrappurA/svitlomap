// Pure: the flight between cities takes under 2 seconds, also when the map is sent to a point
// while it is under way («Де я» opens the city and moves to the phone in one go).
import type { Point } from "../../app/contracts.ts";

/** MapLibre's own speed would take 5-6 s for Львів-Вінниця. Its `maxDuration` would jump instead. */
export const CITY_FLIGHT_MS = 1800; // under 2 s with what surrounds the flight

/** Soft start and landing, very fast middle: the middle half of the time covers 88% of the way. */
export function cityFlightEasing(t: number): number {
  return t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
}

export interface CityFlight { to: Point | null; ends: number } // `to` null: the city's centre

/** How to move to `point` now: null when the flight already goes there, else MapLibre options. */
export function moveDuring(
  flight: CityFlight | null, point: Point, now: number,
): { duration?: number } | null {
  if (!flight || now >= flight.ends) return {}; // MapLibre's own speed
  if (flight.to?.lat === point.lat && flight.to.lon === point.lon) return null;
  return { duration: flight.ends - now };
}
