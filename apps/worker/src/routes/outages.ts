import { kyivStamp, noticeState, OUTAGE_CITIES, type OutagesAnswer } from "@svitlomap/shared";
import { loadOutages } from "../db/city-outages.ts";
import type { Env } from "../env.ts";
import { searchCity } from "../http/search-city.ts";
import { cacheFor, error, json, MAX_AGE } from "../http/responses.ts";

/** GET /api/outages?city=<id>: the company's own outages by address, now and in the next days. */
export async function getOutages(params: URLSearchParams, env: Env, now: Date): Promise<Response> {
  const city = searchCity(params);
  if (!OUTAGE_CITIES.includes(city)) return error(404, "no outage list");
  const { fetchedAt, notices } = await loadOutages(env.DB, city);
  const stamp = kyivStamp(now.toISOString())!;
  const answer: OutagesAnswer = {
    fetchedAt, notices: notices.filter((one) => noticeState(one, stamp) !== "over"),
  };
  return json(answer, 200, cacheFor(MAX_AGE.schedule));
}
