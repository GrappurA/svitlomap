// Audit fix F4 (docs/audit-fixes-f3-f5-plan.md): a push group the queue gave up on leaves its claims
// held, so its pushes would never be planned again. Each cron run undoes claims older than this,
// with the same rules as a failed push (unclaimStatements, unclaimSentStatements).

/** A group needs about 2 minutes of queue tries; the rest is room for a backed-up queue. */
export const STALE_CLAIM_MINUTES = 15;

// sent_at is the time of the claim while a claim is held. Deletes first: rows inserted by the
// claim go, then the rest get their state from before the claim back. The `claim IS NOT NULL`
// lets SQLite use the partial indexes of migration 0006.
const UNDO = [
  `DELETE FROM alert_sent WHERE claim IS NOT NULL AND sent_at < ?1 AND prev_sent_at IS NULL
   RETURNING 1`,
  `UPDATE alert_sent SET sent_at = prev_sent_at, prev_sent_at = NULL, claim = NULL
   WHERE claim IS NOT NULL AND sent_at < ?1 RETURNING 1`,
  `DELETE FROM schedule_sent WHERE claim IS NOT NULL AND sent_at < ?1 AND prev_count IS NULL
   RETURNING 1`,
  `UPDATE schedule_sent SET fingerprint = prev_fingerprint, sent_count = prev_count,
     prev_fingerprint = NULL, prev_count = NULL, claim = NULL
   WHERE claim IS NOT NULL AND sent_at < ?1 RETURNING 1`,
];

/** Undoes every claim held longer than STALE_CLAIM_MINUTES; returns how many records. */
export async function undoStaleClaims(db: D1Database, now: Date): Promise<number> {
  const cut = new Date(now.getTime() - STALE_CLAIM_MINUTES * 60_000).toISOString();
  const results = await db.batch(UNDO.map((sql) => db.prepare(sql).bind(cut)));
  const undone = results.reduce((sum, result) => sum + result.results.length, 0);
  if (undone) console.log(`claims undone: ${undone}`);
  return undone;
}
