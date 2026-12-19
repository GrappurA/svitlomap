// Which cities the address search has data for. Only Lviv until feature 3 adds Вінниця; any
// other city (or the app's hidden test city) gets "nothing found", and no database read.
import { DEFAULT_CITY } from "@svitlomap/shared";

/** The `city` parameter; missing means Lviv, as before the app sent it. */
export function searchCity(params: URLSearchParams): string {
  return params.get("city") || DEFAULT_CITY;
}

export const hasSearchData = (city: string): boolean => city === DEFAULT_CITY;
