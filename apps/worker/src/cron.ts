import { sendSchedulePushes } from "./alerts/schedule-push.ts";
import { watchCity } from "./city-watch.ts";
import { deleteOldData } from "./db/cleanup.ts";
import { undoStaleClaims } from "./db/stale-claims.ts";
import type { Env } from "./env.ts";
import { compareOeif, OEIF_CITY } from "./oeif/compare-job.ts";
import type { Fetcher } from "./schedule/loe-client.ts";
import { updateSchedules } from "./schedule/update.ts";
import { trackLvivRun } from "./schedule/update-alarm.ts";
import { type SvitlobotCity, svitlobotCityOf } from "./svitlobot/cities.ts";
import { updateSvitlobotHours } from "./svitlobot/hours-job.ts";

const CRON_EVERY_MIN = 10; // wrangler.toml

/** Old claims first, so their pushes are planned again in this run (audit F4). Never throws. */
async function schedulePushes(env: Env, fetcher: Fetcher, now: Date): Promise<void> {
  try {
    await undoStaleClaims(env.DB, now);
  } catch (cause) {
    console.error("stale claims", cause instanceof Error ? cause.message : "error");
  }
  await sendSchedulePushes(env.DB, fetcher, env, now);
}

/** A Svitlobot city's run: its hours, then schedule pushes (all cities; claims stop a second push). */
async function runSvitlobot(
  source: SvitlobotCity, env: Env, fetcher: Fetcher, now: Date,
): Promise<void> {
  try {
    await updateSvitlobotHours(source, env, fetcher, now);
  } finally {
    await schedulePushes(env, fetcher, now);
    await watchCity(source.city, env.DB, fetcher, now);
    if (source.city === OEIF_CITY) await compareOeif(env.DB, fetcher, now); // last: it only watches
  }
}

/**
 * Every 10 minutes: the schedule, then schedule pushes from it. Old data goes in the first run of
 * each hour (to save CPU), even when the schedule fails. Schedule pushes never throw, and the
 * failure alarm never stops them. `due`: when the trigger was meant to fire; a late start keeps its city.
 */
export async function runCron(
  env: Env, fetcher: Fetcher, now: Date, cron?: string, due: Date = now,
): Promise<void> {
  const source = svitlobotCityOf(cron, due);
  if (source) return runSvitlobot(source, env, fetcher, now);
  try {
    await trackLvivRun(env, await updateSchedules(env.DB, fetcher, now), now);
    await schedulePushes(env, fetcher, now);
  } finally {
    await watchCity("lviv", env.DB, fetcher, now);
    if (now.getUTCMinutes() < CRON_EVERY_MIN) await deleteOldData(env.DB, now);
  }
}
