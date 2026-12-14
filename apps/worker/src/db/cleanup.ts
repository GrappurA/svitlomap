// The cron job's deletion of old reports, rate rows and IP salts.
import { REPORT_LIMITS } from "@svitlomap/shared";

export async function deleteOldData(db: D1Database, now: Date): Promise<void> {
  const cutoff = new Date(now.getTime() - REPORT_LIMITS.cleanupAfterMs).toISOString();
  await db.batch([
    db.prepare("DELETE FROM reports WHERE created_at < ?").bind(cutoff),
    db.prepare("DELETE FROM rate_hits WHERE created_at < ?").bind(cutoff),
    db.prepare("DELETE FROM ip_salts WHERE created_at < ?").bind(cutoff),
  ]);
}
