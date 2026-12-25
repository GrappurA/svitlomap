// The cron job: fetch both items, keep what parses, record how it went.
import {
  isCurrentDate, isEmptySchedule, kyivDate, kyivStamp, parseSchedule, SUBQUEUES,
} from "@svitlomap/shared";
import { recordFetch } from "../db/fetch-state.ts";
import { loadSchedule, saveSchedule } from "../db/schedules.ts";
import { type Fetcher, fetchRawHtml, TODAY_ITEM, TOMORROW_ITEM } from "./loe-client.ts";

/**
 * city_fetch_state.last_error when the source has no schedule for today: LOE's empty page (a failed
 * run) or a Svitlobot day of zeros only (a good one, svitlobot/hours-job.ts).
 */
export const EMPTY_REASON = "empty";

const message = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

/** Until this Kyiv hour LOE may still show yesterday's date (seen live 2026-12-15). */
const LATE_PUBLISH_UNTIL_HOUR = 6;

/**
 * How today's schedule went, for the alarm (schedule/update-alarm.ts): "good", "failed" with the
 * reason, or "neutral": a readable page with yesterday's date just after midnight while today's
 * hours are already stored.
 */
export type RunOutcome =
  | { status: "good" } | { status: "neutral" } | { status: "failed"; reason: string };

const isYesterday = (date: string, now: Date) =>
  Date.parse(date) - Date.parse(kyivDate(now)) === -86_400_000;

const kyivHour = (now: Date) => Number(kyivStamp(now.toISOString())?.slice(11, 13) ?? 24);

export async function updateSchedules(
  db: D1Database, fetcher: Fetcher, now: Date,
): Promise<RunOutcome> {
  const attemptAt = now.toISOString();
  const errors: string[] = [];
  let succeeded = false;
  let neutral = false;
  let todayProblem: string | null = null;

  async function update(item: number, required: boolean): Promise<void> {
    try {
      const html = await fetchRawHtml(fetcher, item);
      // LOE published nothing for today: still a failed run, but not a fault of ours.
      if (required && isEmptySchedule(html)) throw new Error(EMPTY_REASON);
      const schedule = parseSchedule(html);
      if (!schedule || !isCurrentDate(schedule.date, now)) {
        // Tomorrow is often not published, so only today has to hold a schedule.
        if (required) throw new Error(schedule ? `old date ${schedule.date}` : "unparseable");
        return;
      }
      await saveSchedule(db, schedule, attemptAt, required);
      if (required) {
        if (schedule.date !== kyivDate(now)) {
          neutral = isYesterday(schedule.date, now) && kyivHour(now) < LATE_PUBLISH_UNTIL_HOUR
            && (await loadSchedule(db, kyivDate(now))) !== null;
          throw new Error(`not today: ${schedule.date}`);
        }
        succeeded = true;
      }
      const unknown = SUBQUEUES.filter((group) => schedule.groups[group] === null);
      if (unknown.length) {
        const text = `unknown subqueues ${unknown.join(", ")}`;
        errors.push(`item ${item}: ${text}`);
        if (required) todayProblem = text;
      }
    } catch (cause) {
      errors.push(`item ${item}: ${message(cause)}`);
      if (required) todayProblem = message(cause);
    }
  }

  // Today goes last so that it wins when both items carry the same date and time.
  await update(TOMORROW_ITEM, false);
  await update(TODAY_ITEM, true);

  const summary = errors.join("; ") || null;
  if (summary) console.warn(summary);
  await recordFetch(db, attemptAt, succeeded, summary);
  if (neutral) return { status: "neutral" };
  return todayProblem === null ? { status: "good" } : { status: "failed", reason: todayProblem };
}
