import { DEFAULT_CITY, kyivDate, type ScheduleAnswer, type TomorrowSchedule } from "@svitlomap/shared";
import { loadLastRun } from "../db/city-fetch-state.ts";
import { loadSchedule } from "../db/schedules.ts";
import { tryLoad } from "../db/try-load.ts";
import type { Env } from "../env.ts";
import { cacheFor, error, json, MAX_AGE, NO_STORE } from "../http/responses.ts";
import { hasSearchData, searchCity } from "../http/search-city.ts";
import { nextDate } from "../schedule/next-date.ts";
import { EMPTY_REASON } from "../schedule/update.ts";

/** A run older than this says nothing about LOE's page now. */
const EMPTY_FRESH_MS = 60 * 60_000;

/**
 * One city's copy for today however old (fetchedAt lets the app judge its age), and tomorrow once
 * stored. `city` missing: Lviv (older app copies).
 */
export async function getSchedule(params: URLSearchParams, env: Env, now: Date): Promise<Response> {
  const city = searchCity(params);
  if (!hasSearchData(city)) return error(404, "unknown city");
  const date = kyivDate(now);
  const [today, next] = await Promise.all([
    tryLoad(loadSchedule(env.DB, date, city)),
    tryLoad(loadSchedule(env.DB, nextDate(date), city)),
  ]);
  const schedule = today.value;
  const tomorrow: TomorrowSchedule | null = next.value
    ? { date: nextDate(date), groups: next.value.groups, sourceUpdatedAt: next.value.sourceUpdatedAt }
    : null;
  // Only Lviv reads a page that can be empty; asked only when there are no hours to show.
  const run = city === DEFAULT_CITY && !schedule && !today.failed
    ? await tryLoad(loadLastRun(env.DB, city)) : null;
  const notPublished = run?.value?.error === EMPTY_REASON && !!run.value.attemptAt
    && now.getTime() - Date.parse(run.value.attemptAt) < EMPTY_FRESH_MS;
  const answer: ScheduleAnswer = {
    date,
    groups: schedule?.groups ?? null,
    sourceUpdatedAt: schedule?.sourceUpdatedAt ?? null,
    fetchedAt: schedule?.fetchedAt ?? null,
    tomorrow,
    ...(notPublished && { notPublished: true as const }),
  };
  const failed = today.failed || next.failed || !!run?.failed;
  return json(answer, 200, failed ? NO_STORE : cacheFor(MAX_AGE.schedule));
}
