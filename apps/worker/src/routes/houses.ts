import { listHouses } from "../db/streets.ts";
import type { Env } from "../env.ts";
import { hasSearchData, searchCity } from "../http/search-city.ts";
import { positiveInteger } from "../http/params.ts";
import { cacheFor, error, json, MAX_AGE } from "../http/responses.ts";

/** GET /api/houses?street=<id>: the street's house numbers, for suggestions while typing. */
export async function getHouses(params: URLSearchParams, env: Env): Promise<Response> {
  const streetId = positiveInteger(params.get("street"));
  if (streetId === null) return error(400, "street is required");
  const city = searchCity(params);
  if (!hasSearchData(city)) return json([], 200, cacheFor(MAX_AGE.lists));
  return json(await listHouses(env.DB, streetId, city), 200, cacheFor(MAX_AGE.lists));
}
