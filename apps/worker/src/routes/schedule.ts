import { kyivDate, type ScheduleAnswer } from "@svitlomap/shared";
import { loadSchedule } from "../db/schedules.ts";
import { tryLoad } from "../db/try-load.ts";
import type { Env } from "../env.ts";
import { cacheFor, json, MAX_AGE, NO_STORE } from "../http/responses.ts";

/** Today's copy however old: fetchedAt lets the app judge and show its age. */
export async function getSchedule(_params: URLSearchParams, env: Env, now: Date): Promise<Response> {
  const date = kyivDate(now);
  const { value: schedule, failed } = await tryLoad(loadSchedule(env.DB, date));
  const answer: ScheduleAnswer = {
    date,
    groups: schedule?.groups ?? null,
    sourceUpdatedAt: schedule?.sourceUpdatedAt ?? null,
    fetchedAt: schedule?.fetchedAt ?? null,
  };
  return json(answer, 200, failed ? NO_STORE : cacheFor(MAX_AGE.schedule));
}
