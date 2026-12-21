import { sendSchedulePushes } from "./alerts/schedule-push.ts";
import { deleteOldData } from "./db/cleanup.ts";
import { undoStaleClaims } from "./db/stale-claims.ts";
import type { Env } from "./env.ts";
import type { Fetcher } from "./schedule/loe-client.ts";
import { updateSchedules } from "./schedule/update.ts";
import { trackLvivRun } from "./schedule/update-alarm.ts";
import { updateVinnytsiaHours } from "./vinnytsia/hours-job.ts";

const CRON_EVERY_MIN = 10; // wrangler.toml
/** wrangler.toml's second trigger: Вінниця, 5 minutes after each Lviv run. */
export const VINNYTSIA_CRON = "5-59/10 * * * *";

/** Old claims first, so their pushes are planned again in this run (audit F4). Never throws. */
async function schedulePushes(env: Env, fetcher: Fetcher, now: Date): Promise<void> {
  try {
    await undoStaleClaims(env.DB, now);
  } catch (cause) {
    console.error("stale claims", cause instanceof Error ? cause.message : "error");
  }
  await sendSchedulePushes(env.DB, fetcher, env, now);
}

/** The Вінниця run: its hours, then schedule pushes (all cities; claims stop a second push). */
async function runVinnytsia(env: Env, fetcher: Fetcher, now: Date): Promise<void> {
  try {
    await updateVinnytsiaHours(env, fetcher, now);
  } finally {
    await schedulePushes(env, fetcher, now);
  }
}

/**
 * Every 10 minutes: the schedule, then schedule pushes from it. Old data goes in the first run of
 * each hour (to save CPU), even when the schedule fails. Schedule pushes never throw, and the
 * failure alarm never stops them.
 */
export async function runCron(env: Env, fetcher: Fetcher, now: Date, cron?: string): Promise<void> {
  if (cron === VINNYTSIA_CRON) return runVinnytsia(env, fetcher, now);
  try {
    await trackLvivRun(env, await updateSchedules(env.DB, fetcher, now), now);
    await schedulePushes(env, fetcher, now);
  } finally {
    if (now.getUTCMinutes() < CRON_EVERY_MIN) await deleteOldData(env.DB, now);
  }
}
