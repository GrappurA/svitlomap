// Table oeif_compare: what the two sources said, a new row only when something changed.
export interface CompareRow {
  day: string;
  svitlobotUpdatedAt: string | null;
  svitlobot: string | null;
  oeifUpdatedAt: string | null;
  oeif: string | null;
  raw: string | null;
  matches: string | null;
  summary: string;
  error: string | null;
}

/** Adds the row, or counts one more run on the day's latest row when that says the same. */
export async function saveCompare(db: D1Database, row: CompareRow, at: string): Promise<void> {
  const values = [
    row.svitlobotUpdatedAt, row.svitlobot, row.oeifUpdatedAt, row.oeif, row.raw, row.matches,
    row.summary, row.error,
  ];
  const last = await db
    .prepare(`SELECT id, svitlobot_updated_at, svitlobot, oeif_updated_at, oeif, raw, matches, summary, error
      FROM oeif_compare WHERE day = ? ORDER BY id DESC LIMIT 1`)
    .bind(row.day)
    .first<Record<string, string | number | null>>();
  if (last) {
    const { id, ...stored } = last;
    if (JSON.stringify(Object.values(stored)) === JSON.stringify(values)) {
      await db.prepare("UPDATE oeif_compare SET last_seen_at = ?, runs = runs + 1 WHERE id = ?")
        .bind(at, id!).run();
      return;
    }
  }
  await db
    .prepare(`INSERT INTO oeif_compare (day, checked_at, last_seen_at, runs, svitlobot_updated_at,
        svitlobot, oeif_updated_at, oeif, raw, matches, summary, error)
      VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(row.day, at, at, ...values)
    .run();
}
