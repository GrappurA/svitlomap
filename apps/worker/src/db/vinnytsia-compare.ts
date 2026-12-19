// Rows of the Вінниця comparison job (docs/vinnytsia-compare-plan.md). A run whose data equals the
// day's newest row only moves that row's last_seen_at, to keep D1 writes low.

export interface CompareRow {
  day: string;
  svitlobotUpdatedAt: string | null;
  svitlobot: string | null;   // ScheduleGroups JSON, null when the source failed
  svitlolive: string | null;  // ScheduleGroups JSON, null when the source failed or lacks the day
  matches: string;            // DayMatches JSON
  summary: string;            // the worst match
  error: string | null;
}

const KEEP_MS = 21 * 24 * 60 * 60 * 1000;

/** Writes the run for one day; returns whether it added a row (data changed). */
export async function saveCompareRun(db: D1Database, row: CompareRow, now: Date): Promise<boolean> {
  const at = now.toISOString();
  const last = await db.prepare(
    `SELECT id, svitlobot_updated_at, svitlobot, svitlolive, error FROM vinnytsia_compare
       WHERE day = ? ORDER BY id DESC LIMIT 1`,
  ).bind(row.day).first<Record<string, string | null>>();
  if (last && last.svitlobot_updated_at === row.svitlobotUpdatedAt
    && last.svitlobot === row.svitlobot && last.svitlolive === row.svitlolive
    && last.error === row.error) {
    await db.prepare("UPDATE vinnytsia_compare SET last_seen_at = ? WHERE id = ?")
      .bind(at, last.id).run();
    return false;
  }
  await db.prepare(
    `INSERT INTO vinnytsia_compare (day, checked_at, last_seen_at, svitlobot_updated_at, svitlobot,
       svitlolive, matches, summary, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(row.day, at, at, row.svitlobotUpdatedAt, row.svitlobot, row.svitlolive, row.matches,
    row.summary, row.error).run();
  return true;
}

export async function deleteOldCompareRows(db: D1Database, now: Date): Promise<void> {
  await db.prepare("DELETE FROM vinnytsia_compare WHERE last_seen_at < ?")
    .bind(new Date(now.getTime() - KEEP_MS).toISOString()).run();
}
