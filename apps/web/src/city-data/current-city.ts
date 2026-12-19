// The city that is open: one small store (read, set, subscribe), so the data, the map and the
// screens follow a switch. The choice kept between visits is `state/city-choice.ts`.
import { cityById, DEFAULT_CITY } from "@svitlomap/shared";

let current = DEFAULT_CITY;
const listeners = new Set<() => void>();

export const getCity = (): string => current;

export function setCity(id: string): void {
  if (id === current) return;
  current = id;
  for (const listener of listeners) listener();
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
