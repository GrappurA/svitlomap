import { alertsOf, GAV_CHANNELS, type GavAnswer } from "@svitlomap/shared";
import { loadGav } from "../db/city-alerts.ts";
import type { Env } from "../env.ts";
import { searchCity } from "../http/search-city.ts";
import { cacheFor, error, json, MAX_AGE } from "../http/responses.ts";

/** GET /api/gav?city=<id>: emergency cuts the company says are on in its region. */
export async function getGav(params: URLSearchParams, env: Env, now: Date): Promise<Response> {
  const city = searchCity(params);
  if (!Object.hasOwn(GAV_CHANNELS, city)) return error(404, "no warnings");
  const { fetchedAt, state } = await loadGav(env.DB, city);
  const answer: GavAnswer = { fetchedAt, alerts: alertsOf(state, now) };
  return json(answer, 200, cacheFor(MAX_AGE.schedule));
}
