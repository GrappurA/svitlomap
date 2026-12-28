import { kyivStamp, noticeState, OUTAGE_CITIES, type OutagesAnswer } from "@svitlomap/shared";
import { loadOutages } from "../db/city-outages.ts";
import type { Env } from "../env.ts";
import { readJson } from "../http/body.ts";
import { searchCity } from "../http/search-city.ts";
import { cacheFor, error, json, MAX_AGE, NO_STORE, refuse } from "../http/responses.ts";
import { POE_CITY, storePoeRows } from "../poe/job.ts";
import { parsePoeRows } from "../poe/validate.ts";
import { storeVoeRows, VOE_CITY } from "../voe/outages-job.ts";
import { MAX_BODY_BYTES, parseRows } from "../voe/validate.ts";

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

const digest = async (text: string) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));

/** Compares digests to the end, so the time taken tells nothing about the key. */
async function sameKey(given: string, key: string): Promise<boolean> {
  const [a, b] = await Promise.all([digest(given), digest(key)]);
  return a.reduce((diff, byte, index) => diff | (byte ^ b[index]!), 0) === 0;
}

/**
 * POST /api/outages?city=<id>: a city's full lists, from the fetcher that holds the key.
 * Without `city` they are Вінниця's, as the first fetchers send them. {rows} or {streetRows}.
 */
export async function postOutages(request: Request, env: Env, now: Date): Promise<Response> {
  const given = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!env.OUTAGES_KEY || !given || !(await sameKey(given, env.OUTAGES_KEY))) return error(401, "no access");
  const body = await readJson(request, MAX_BODY_BYTES);
  if (!body.ok) return refuse(body.reason);
  const city = new URL(request.url).searchParams.get("city") ?? VOE_CITY;
  if (city === VOE_CITY) {
    const rows = parseRows(body.value);
    if (rows) return json(await storeVoeRows(env.DB, rows, now), 200, NO_STORE);
  }
  if (city === POE_CITY) {
    const rows = parsePoeRows(body.value);
    if (rows) return json(await storePoeRows(env.DB, rows, now), 200, NO_STORE);
  }
  return refuse("bad_request");
}
