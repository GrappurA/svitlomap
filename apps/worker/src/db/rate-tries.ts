// Counts every try of a write, refused ones too, one row per hashed key and hour. One statement
// raises the counter and stops at the limit, so parallel requests cannot pass it, and a refused
// request writes nothing. (Accepted writes are counted separately in rate.ts.)

/** The hour a time falls in, as the counter's key: "2026-12-20T14". */
export const hourOf = (at: Date) => at.toISOString().slice(0, 13);

/** True when this try is within `limit` for the hour; false when the key is already at it. */
export async function countTry(
  db: D1Database, key: string, limit: number, now: Date,
): Promise<boolean> {
  const row = await db
    .prepare(
      `INSERT INTO rate_tries (key, hour, tries) VALUES (?, ?, 1)
       ON CONFLICT (key, hour) DO UPDATE SET tries = tries + 1 WHERE tries < ?
       RETURNING tries`,
    )
    .bind(key, hourOf(now), limit)
    .first<{ tries: number }>();
  return row !== null;
}
