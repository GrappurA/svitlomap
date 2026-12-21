// One city's Svitlobot run (its own cron, cities.ts): the files «only if changed», today and
// tomorrow stored under the city's id, the owner emailed after an hour of failures.
import {
  kyivDate, kyivStamp, type ScheduleGroups, svitlobotGroups, svitlobotUpdatedAt,
} from "@svitlomap/shared";
import {
  loadCityFetchState, saveCityFetchState, touchSchedules,
} from "../db/city-fetch-state.ts";
import { loadSchedule, saveSchedule } from "../db/schedules.ts";
import type { Env } from "../env.ts";
import type { Fetcher } from "../schedule/loe-client.ts";
import { nextDate } from "../schedule/next-date.ts";
import { afterRun, alarmDue } from "../schedule/alarm.ts";
import type { SvitlobotCity } from "./cities.ts";
import { alarmEmail } from "./hours-alarm.ts";
import { type Etags, readSvitlobot } from "./svitlobot-client.ts";

const known = (groups: ScheduleGroups) => Object.values(groups).some((g) => g !== null);

/**
 * Stores what changed; returns the new ETags. Throws when today is missing or a file fails.
 * `lastSuccessAt`: the first run of a Kyiv day reads everything, since the week's files did not
 * change but the day did (a new tomorrow to store).
 */
async function update(
  db: D1Database, fetcher: Fetcher, source: SvitlobotCity, etags: Etags | null,
  lastSuccessAt: string | null, now: Date,
) {
  const { city, folder } = source;
  const at = now.toISOString();
  const today = kyivDate(now);
  const tomorrow = nextDate(today);
  const sameDay = lastSuccessAt !== null && kyivDate(new Date(lastSuccessAt)) === today;
  const haveToday = sameDay && (await loadSchedule(db, today, city)) !== null;
  const read = await readSvitlobot(fetcher, folder, haveToday ? etags : null);
  if (!read.changed) {
    await touchSchedules(db, city, [today, tomorrow], at);
    return etags;
  }
  const sourceUpdatedAt = kyivStamp(svitlobotUpdatedAt(read.files));
  const next = svitlobotGroups(read.files, tomorrow);
  if (known(next)) await saveSchedule(db, { date: tomorrow, sourceUpdatedAt, groups: next }, at, false, city);
  const groups = svitlobotGroups(read.files, today);
  if (!known(groups)) throw new Error(`today ${today} not published`);
  await saveSchedule(db, { date: today, sourceUpdatedAt, groups }, at, true, city);
  return read.etags;
}

export async function updateSvitlobotHours(
  source: SvitlobotCity, env: Env, fetcher: Fetcher, now: Date,
): Promise<void> {
  const { city } = source;
  const at = now.toISOString();
  const prev = await loadCityFetchState(env.DB, city);
  let error: string | null = null;
  let etags = prev.etags;
  try {
    etags = await update(env.DB, fetcher, source, prev.etags, prev.lastSuccessAt, now);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : String(cause);
    console.warn(`${city} hours: ${error}`);
  }
  const state = { ...afterRun(prev, error === null, at), etags };
  if (error !== null && alarmDue(state, now) && env.EMAIL && env.FEEDBACK_TO) {
    try {
      await env.EMAIL.send(alarmEmail(source.nameGen, state, error, env.FEEDBACK_TO));
      state.alarmDay = kyivDate(now);
    } catch (cause) {
      console.error(`${city} alarm email failed:`, cause instanceof Error ? cause.name : "unknown");
    }
  }
  await saveCityFetchState(env.DB, city, at, error, state);
}
