import { sendSchedulePushes } from "./alerts/schedule-push.ts";
import { deleteOldData } from "./db/cleanup.ts";
import type { Env } from "./env.ts";
import type { Fetcher } from "./schedule/loe-client.ts";
import { updateSchedules } from "./schedule/update.ts";

const CRON_EVERY_MIN = 10; // wrangler.toml

/**
 * Every 10 minutes: the schedule, then schedule pushes from it. Old data goes in the first run of
 * each hour (to save CPU), even when the schedule fails. Schedule pushes never throw.
 */
export async function runCron(env: Env, fetcher: Fetcher, now: Date): Promise<void> {
  try {
    await updateSchedules(env.DB, fetcher, now);
    await sendSchedulePushes(env.DB, fetcher, env, now);
  } finally {
    if (now.getUTCMinutes() < CRON_EVERY_MIN) await deleteOldData(env.DB, now);
  }
}
