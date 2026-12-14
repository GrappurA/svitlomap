// Records of schedule pushes (schema.sql, schedule_sent) and the compare-and-set writes that
// make each push go once, even when two cron runs overlap.

export type SentKind = "tomorrow" | "today" | "warning";

export interface SentRow {
  deviceHash: string; kind: SentKind; key: string; fingerprint: string; sentCount: number;
}

/**
 * A write to one record. `expect` null inserts it and does nothing if it exists; otherwise it
 * updates it only while it still holds `expect`. Either way the statement returns a row only
 * when it wrote, so of two concurrent runs only one wins.
 */
export interface SentWrite {
  deviceHash: string; kind: SentKind; key: string; fingerprint: string; sentCount: number;
  expect: { fingerprint: string; sentCount: number } | null;
}

/** Every record. Rows live 2 days, so this stays small. */
export async function loadSent(db: D1Database): Promise<SentRow[]> {
  const { results } = await db
    .prepare(
      `SELECT device_hash AS deviceHash, kind, key, fingerprint, sent_count AS sentCount
       FROM schedule_sent`,
    )
    .all<SentRow>();
  return results;
}

/**
 * A claim (with `claim` set) keeps the previous fingerprint and count, so a failed push can be
 * undone. A silent write (claim null) only moves the baseline and leaves any claim alone.
 */
export function sentWriteStatement(
  db: D1Database, write: SentWrite, claim: string | null, at: string,
): D1PreparedStatement {
  const { deviceHash, kind, key, fingerprint, sentCount, expect } = write;
  if (!expect) {
    return db
      .prepare(
        `INSERT INTO schedule_sent
         (device_hash, kind, key, fingerprint, sent_count, sent_at, prev_fingerprint, prev_count,
           claim)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL, NULL, ?7)
         ON CONFLICT (device_hash, kind, key) DO NOTHING
         RETURNING sent_count`,
      )
      .bind(deviceHash, kind, key, fingerprint, sentCount, at, claim);
  }
  const where = `WHERE device_hash = ?1 AND kind = ?2 AND key = ?3 AND fingerprint = ?7
    AND sent_count = ?8`;
  const sql = claim
    ? `UPDATE schedule_sent SET prev_fingerprint = fingerprint, prev_count = sent_count,
         fingerprint = ?4, sent_count = ?5, sent_at = ?6, claim = ?9 ${where} RETURNING sent_count`
    : `UPDATE schedule_sent SET fingerprint = ?4, sent_count = ?5, sent_at = ?6 ${where}
         RETURNING sent_count`;
  const values = [deviceHash, kind, key, fingerprint, sentCount, at, expect.fingerprint,
    expect.sentCount];
  return db.prepare(sql).bind(...(claim ? [...values, claim] : values));
}

/**
 * Undoes a claim whose push failed, so a later run retries: an inserted record goes, an updated
 * one gets its previous state back. Does nothing once another claim has replaced it.
 */
export function unclaimSentStatements(
  db: D1Database, write: SentWrite, claim: string,
): D1PreparedStatement[] {
  const key = "device_hash = ?1 AND kind = ?2 AND key = ?3 AND claim = ?4";
  const bind = [write.deviceHash, write.kind, write.key, claim];
  return [
    db.prepare(`DELETE FROM schedule_sent WHERE ${key} AND prev_count IS NULL`).bind(...bind),
    db.prepare(
      `UPDATE schedule_sent SET fingerprint = prev_fingerprint, sent_count = prev_count,
         prev_fingerprint = NULL, prev_count = NULL, claim = NULL
       WHERE ${key}`,
    ).bind(...bind),
  ];
}
