import { deleteOldData } from "./db/cleanup.ts";
import type { Fetcher } from "./schedule/loe-client.ts";
import { updateSchedules } from "./schedule/update.ts";

/** Every 10 minutes: the schedule, then old data, which goes even when the schedule fails. */
export async function runCron(db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  try {
    await updateSchedules(db, fetcher, now);
  } finally {
    await deleteOldData(db, now);
  }
}
