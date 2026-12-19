// Which city a search or schedule request is for. Cities with data of their own answer from
// their rows; any other city (the app's hidden test city) gets "nothing found", and no read.
import { DEFAULT_CITY, dataCityById } from "@svitlomap/shared";

/** The `city` parameter; missing means Lviv, as before the app sent it. */
export function searchCity(params: URLSearchParams): string {
  return params.get("city") || DEFAULT_CITY;
}

export const hasSearchData = (city: string): boolean => dataCityById(city) !== null;
