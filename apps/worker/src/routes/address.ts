import {
  type AddressAnswer, DEFAULT_CITY, houseKey, isStale, kyivDate, subqueueSchedules,
} from "@svitlomap/shared";
import { loadLastSuccess } from "../db/fetch-state.ts";
import { loadCityFetchState } from "../db/city-fetch-state.ts";
import { loadSchedule } from "../db/schedules.ts";
import { findHouse, findStreet } from "../db/streets.ts";
import { tryLoad } from "../db/try-load.ts";
import type { Env } from "../env.ts";
import { hasSearchData, searchCity } from "../http/search-city.ts";
import { positiveInteger } from "../http/params.ts";
import { cacheFor, error, json, MAX_AGE, NO_STORE } from "../http/responses.ts";

export async function getAddress(
  params: URLSearchParams,
  env: Env,
  now: Date,
): Promise<Response> {
  const streetId = positiveInteger(params.get("street"));
  const key = houseKey(params.get("house")?.slice(0, 30) ?? "");
  if (streetId === null || !key) return error(400, "street and house are required");

  const city = searchCity(params);
  if (!hasSearchData(city)) return error(404, "address not listed");

  const [street, house] = await Promise.all([
    findStreet(env.DB, streetId, city),
    findHouse(env.DB, streetId, key, city),
  ]);
  if (!street || !house) return error(404, "address not listed");

  const date = kyivDate(now);
  const [{ value: schedule, failed }, { value: lastSuccessAt, failed: stateFailed }] =
    await Promise.all([
      tryLoad(loadSchedule(env.DB, date, city)),
      tryLoad(city === DEFAULT_CITY ? loadLastSuccess(env.DB)
        : loadCityFetchState(env.DB, city).then((state) => state.lastSuccessAt)),
    ]);
  // An old copy is not the current schedule, so it is reported as unknown.
  const stale = isStale(schedule?.fetchedAt ?? null, now);
  const answer: AddressAnswer = {
    street,
    house: house.house,
    lat: house.lat,
    lon: house.lon,
    date,
    subqueues: subqueueSchedules(house.subqueues, stale ? null : (schedule?.groups ?? null)),
    sourceUpdatedAt: schedule?.sourceUpdatedAt ?? null,
    lastSuccessAt,
    stale,
  };
  return json(answer, 200, failed || stateFailed ? NO_STORE : cacheFor(MAX_AGE.address));
}
