import {
  type AddressAnswer, houseKey, isStale, kyivDate, subqueueSchedules,
} from "@svitlomap/shared";
import { loadLastSuccess } from "../db/fetch-state.ts";
import { loadSchedule } from "../db/schedules.ts";
import { findHouse, findStreet } from "../db/streets.ts";
import type { Env } from "../env.ts";
import { positiveInteger } from "../http/params.ts";
import { error, json } from "../http/responses.ts";

/** A schedule that cannot be loaded is unknown, not an error: the subqueue is still useful. */
function orNull<T>(load: Promise<T | null>): Promise<T | null> {
  return load.catch((cause) => {
    console.error("schedule load failed", cause);
    return null;
  });
}

export async function getAddress(
  params: URLSearchParams,
  env: Env,
  now: Date,
): Promise<Response> {
  const streetId = positiveInteger(params.get("street"));
  const key = houseKey(params.get("house")?.slice(0, 30) ?? "");
  if (streetId === null || !key) return error(400, "street and house are required");

  const [street, house] = await Promise.all([
    findStreet(env.DB, streetId),
    findHouse(env.DB, streetId, key),
  ]);
  if (!street || !house) return error(404, "address not listed");

  const date = kyivDate(now);
  const [schedule, lastSuccessAt] = await Promise.all([
    orNull(loadSchedule(env.DB, date)),
    orNull(loadLastSuccess(env.DB)),
  ]);
  // An old copy is not the current schedule, so it is reported as unknown.
  const stale = isStale(schedule?.fetchedAt ?? null, now);
  const answer: AddressAnswer = {
    street,
    house: house.house,
    date,
    subqueues: subqueueSchedules(house.subqueues, stale ? null : (schedule?.groups ?? null)),
    sourceUpdatedAt: schedule?.sourceUpdatedAt ?? null,
    lastSuccessAt,
    stale,
  };
  return json(answer);
}
