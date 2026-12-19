// The city whose data set the app loads. One today; feature 2 (several cities) replaces this
// constant with the city picker. `lviv` holds Lviv with Оброшине.
export const CURRENT_CITY = "lviv";

/** The folder of a city's set, as written by scripts/build-data.mjs and served by the Worker. */
export function cityFolder(city: string): string {
  return `/data/${city}/`;
}
