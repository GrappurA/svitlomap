import { listHouses } from "../db/streets.ts";
import type { Env } from "../env.ts";
import { positiveInteger } from "../http/params.ts";
import { cacheFor, error, json, MAX_AGE } from "../http/responses.ts";

/** GET /api/houses?street=<id>: the street's house numbers, for suggestions while typing. */
export async function getHouses(params: URLSearchParams, env: Env): Promise<Response> {
  const streetId = positiveInteger(params.get("street"));
  if (streetId === null) return error(400, "street is required");
  return json(await listHouses(env.DB, streetId), 200, cacheFor(MAX_AGE.lists));
}
