// The city that is open: one small store (read, set, subscribe), so the data, the map and the
// screens follow a switch. The choice kept between visits is `state/city-choice.ts`.
import { cityById, DEFAULT_CITY, type Point } from "@svitlomap/shared";

let current = DEFAULT_CITY;
let landing: Point | null = null;
const listeners = new Set<() => void>();

export const getCity = (): string => current;

/** `at`: where the map should go in the new city; null: its centre. */
export function setCity(id: string, at: Point | null = null): void {
  if (id === current) return;
  current = id;
  landing = at;
  for (const listener of listeners) listener();
}

/** The point given with the last switch; given once. */
export function takeLanding(): Point | null {
  const at = landing;
  landing = null;
  return at;
}

export function subscribeCity(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The data set a city shows: `test` reuses Lviv's. */
export function dataCityOf(city: string): string {
  return cityById(city)?.dataCity ?? city;
}

/** The folder of a city's set, as written by scripts/build-data.mjs and served by the Worker. */
export function cityFolder(city: string): string {
  return `/data/${dataCityOf(city)}/`;
}
