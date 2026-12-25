// One city's Svitlobot run (its own cron, cities.ts): the files «only if changed», today and
// tomorrow stored under the city's id, the owner emailed after an hour of failures.
import {
  kyivDate, kyivStamp, type ScheduleGroups, svitlobotGroups, svitlobotUpdatedAt,
} from "@svitlomap/shared";
import {
  type CityFetchState, loadCityFetchState, saveCityFetchState, touchSchedules,
} from "../db/city-fetch-state.ts";
import { loadSchedule, saveSchedule } from "../db/schedules.ts";
import type { Env } from "../env.ts";
import type { Fetcher } from "../schedule/loe-client.ts";
import { nextDate } from "../schedule/next-date.ts";
import { EMPTY_REASON } from "../schedule/update.ts";
import { afterRun, alarmDue } from "../schedule/alarm.ts";
import type { SvitlobotCity } from "./cities.ts";
import { hasNoOutages, isWhole } from "./empty-day.ts";
import { alarmEmail } from "./hours-alarm.ts";
import { type Etags, readSvitlobot } from "./svitlobot-client.ts";

const known = (groups: ScheduleGroups) => Object.values(groups).some((g) => g !== null);

interface Updated {
  etags: Etags | null;
  empty: boolean; // today is not published: only zeros, and no whole schedule for it was held
}

/**
 * Stores what changed. Throws when today is missing or a file fails. The first run of a Kyiv day
 * reads everything, since the week's files did not change but the day did (a new tomorrow to
 * store). Later runs ask «only if changed», also on a day found empty; not after a failure while
 * the day is incomplete, since the reason `empty` is lost then.
 */
async function update(
  db: D1Database, fetcher: Fetcher, source: SvitlobotCity, prev: CityFetchState, now: Date,
): Promise<Updated> {
  const { city, folder } = source;
  const at = now.toISOString();
  const today = kyivDate(now);
  const tomorrow = nextDate(today);
  const sameDay = prev.lastSuccessAt !== null && kyivDate(new Date(prev.lastSuccessAt)) === today;
  const held = await loadSchedule(db, today, city);
  const whole = held !== null && isWhole(held.groups);
  const stillEmpty = !whole && prev.lastError === EMPTY_REASON;
  const settled = whole || stillEmpty || (held !== null && prev.lastError === null);
  const read = await readSvitlobot(fetcher, folder, sameDay && settled ? prev.etags : null);
  if (!read.changed) {
    // Hours withdrawn before the day began may still be held in part: those must grow stale.
    await touchSchedules(db, city, stillEmpty ? [tomorrow] : [today, tomorrow], at);
    return { etags: prev.etags, empty: stillEmpty };
  }
  const sourceUpdatedAt = kyivStamp(svitlobotUpdatedAt(read.files));
  const next = svitlobotGroups(read.files, tomorrow);
  if (known(next)) await saveSchedule(db, { date: tomorrow, sourceUpdatedAt, groups: next }, at, false, city);
  const groups = svitlobotGroups(read.files, today);
  if (!known(groups)) throw new Error(`today ${today} not published`);
  if (!whole && hasNoOutages(groups)) return { etags: read.etags, empty: true };
  await saveSchedule(db, { date: today, sourceUpdatedAt, groups }, at, true, city);
  return { etags: read.etags, empty: false };
}

export async function updateSvitlobotHours(
  source: SvitlobotCity, env: Env, fetcher: Fetcher, now: Date,
): Promise<void> {
  const { city } = source;
  const at = now.toISOString();
  const prev = await loadCityFetchState(env.DB, city);
  let error: string | null = null;
  let etags = prev.etags;
  let empty = false;
  try {
    ({ etags, empty } = await update(env.DB, fetcher, source, prev, now));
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
  // An unpublished day is a good run with a reason: no failure count and no email.
  await saveCityFetchState(env.DB, city, at, error ?? (empty ? EMPTY_REASON : null), state);
}
