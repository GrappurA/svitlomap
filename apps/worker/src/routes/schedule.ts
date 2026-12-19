import { kyivDate, type ScheduleAnswer, type TomorrowSchedule } from "@svitlomap/shared";
import { loadSchedule } from "../db/schedules.ts";
import { tryLoad } from "../db/try-load.ts";
import type { Env } from "../env.ts";
import { cacheFor, error, json, MAX_AGE, NO_STORE } from "../http/responses.ts";
import { hasSearchData, searchCity } from "../http/search-city.ts";
import { nextDate } from "../schedule/next-date.ts";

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
  const answer: ScheduleAnswer = {
    date,
    groups: schedule?.groups ?? null,
    sourceUpdatedAt: schedule?.sourceUpdatedAt ?? null,
    fetchedAt: schedule?.fetchedAt ?? null,
    tomorrow,
  };
  return json(answer, 200, today.failed || next.failed ? NO_STORE : cacheFor(MAX_AGE.schedule));
}
