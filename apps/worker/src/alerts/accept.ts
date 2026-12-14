// Checks the limits of alert writes, then stores or removes an alert.
import {
  ALERT_LIMITS, type AlertOffRequest, type AlertRequest, REPORT_LIMITS, type ReportError,
} from "@svitlomap/shared";
import { alertStatement, countAlerts, deleteAlertStatement } from "../db/alerts.ts";
import { countHits, hitStatement } from "../db/rate.ts";
import { validPublicKey } from "../push/keys.ts";
import { hashDevice } from "../reports/hash.ts";
import type { Keys } from "../reports/keys.ts";

async function overDailyCaps(db: D1Database, keys: Keys, now: Date): Promise<boolean> {
  // Rate rows live 24 hours (the cron cleanup), which is this window.
  const since = new Date(now.getTime() - REPORT_LIMITS.cleanupAfterMs).toISOString();
  const [device, ip] = await Promise.all([
    countHits(db, keys.deviceHash, "alert", since),
    countHits(db, keys.ipHash, "alert", since),
  ]);
  return device >= ALERT_LIMITS.deviceWritesPerDay || ip >= ALERT_LIMITS.ipWritesPerDay;
}

/** Null when the alert was stored. */
export async function acceptAlert(
  db: D1Database, request: AlertRequest, keys: Keys, now: Date,
): Promise<ReportError | null> {
  if (!(await validPublicKey(request.subscription.p256dh))) return "bad_request";
  if (await overDailyCaps(db, keys, now)) return "rate_limited";
  const counts = await countAlerts(db, keys.deviceHash, request.line.id);
  if (counts.device >= ALERT_LIMITS.linesPerDevice || counts.total >= ALERT_LIMITS.totalAlerts) {
    return "rate_limited";
  }
  const at = now.toISOString();
  await db.batch([
    alertStatement(db, keys.deviceHash, request.line, request.subscription, at),
    hitStatement(db, keys.deviceHash, "alert", at),
    hitStatement(db, keys.ipHash, "alert", at),
  ]);
  return null;
}

/**
 * Removes the alert, also when there was none. Never limited or counted: turning alerts off
 * deletes a stored position, so it must always work.
 */
export async function removeAlert(db: D1Database, request: AlertOffRequest): Promise<void> {
  await deleteAlertStatement(db, await hashDevice(request.device), request.lineId).run();
}
