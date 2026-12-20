// The cron job's deletion of old reports, rate rows, try counters, IP salts, sent-alert and schedule-push rows,
// expired alerts and old feedback.
import { FEEDBACK_LIMITS, REPORT_LIMITS, SCHEDULE_ALERTS } from "@svitlomap/shared";
import { ALERT_TIMES } from "../alerts/settings.ts";
import { hourOf } from "./rate-tries.ts";

const ago = (now: Date, ms: number) => new Date(now.getTime() - ms).toISOString();

export async function deleteOldData(db: D1Database, now: Date): Promise<void> {
  const cutoff = ago(now, REPORT_LIMITS.cleanupAfterMs);
  const expired = ago(now, ALERT_TIMES.expiryMs);
  await db.batch([
    db.prepare(
      `DELETE FROM alert_sent WHERE (device_hash, line_id) IN
         (SELECT device_hash, line_id FROM alerts WHERE confirmed_at < ?)`,
    ).bind(expired),
    db.prepare("DELETE FROM alerts WHERE confirmed_at < ?").bind(expired),
    db.prepare("DELETE FROM alert_sent WHERE sent_at < ?").bind(ago(now, ALERT_TIMES.sentKeepMs)),
    db.prepare("DELETE FROM schedule_sent WHERE sent_at < ?")
      .bind(ago(now, SCHEDULE_ALERTS.keepMs)),
    db.prepare("DELETE FROM reports WHERE created_at < ?").bind(cutoff),
    db.prepare("DELETE FROM rate_hits WHERE created_at < ?").bind(cutoff),
    db.prepare("DELETE FROM rate_tries WHERE hour < ?").bind(hourOf(new Date(now.getTime() - 2 * 3_600_000))),
    db.prepare("DELETE FROM feedback WHERE created_at < ?").bind(ago(now, FEEDBACK_LIMITS.keepMs)),
    db.prepare("DELETE FROM ip_salts WHERE created_at < ?").bind(cutoff),
  ]);
}
