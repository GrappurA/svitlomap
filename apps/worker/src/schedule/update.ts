// The cron job: fetch both items, keep what parses, record how it went.
import { isCurrentDate, kyivDate, parseSchedule, SUBQUEUES } from "@svitlomap/shared";
import { recordFetch } from "../db/fetch-state.ts";
import { saveSchedule } from "../db/schedules.ts";
import { type Fetcher, fetchRawHtml, TODAY_ITEM, TOMORROW_ITEM } from "./loe-client.ts";

const message = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

export async function updateSchedules(db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  const attemptAt = now.toISOString();
  const errors: string[] = [];
  let succeeded = false;

  async function update(item: number, required: boolean): Promise<void> {
    try {
      const schedule = parseSchedule(await fetchRawHtml(fetcher, item));
      if (!schedule || !isCurrentDate(schedule.date, now)) {
        // Tomorrow is often not published, so only today has to hold a schedule.
        if (required) throw new Error(schedule ? `old date ${schedule.date}` : "unparseable");
        return;
      }
      await saveSchedule(db, schedule, attemptAt, required);
      if (required) {
        if (schedule.date !== kyivDate(now)) throw new Error(`not today: ${schedule.date}`);
        succeeded = true;
      }
      const unknown = SUBQUEUES.filter((group) => schedule.groups[group] === null);
      if (unknown.length) errors.push(`item ${item}: unknown subqueues ${unknown.join(", ")}`);
    } catch (cause) {
      errors.push(`item ${item}: ${message(cause)}`);
    }
  }

  // Today goes last so that it wins when both items carry the same date and time.
  await update(TOMORROW_ITEM, false);
  await update(TODAY_ITEM, true);

  const summary = errors.join("; ") || null;
  if (summary) console.warn(summary);
  await recordFetch(db, attemptAt, succeeded, summary);
}
