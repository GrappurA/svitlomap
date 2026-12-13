export async function loadLastSuccess(db: D1Database): Promise<string | null> {
  const row = await db
    .prepare("SELECT last_success_at FROM fetch_state WHERE id = 1")
    .first<{ last_success_at: string | null }>();
  return row?.last_success_at ?? null;
}

/** A failed attempt keeps the earlier success time. */
export async function recordFetch(
  db: D1Database,
  attemptAt: string,
  succeeded: boolean,
  lastError: string | null,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO fetch_state (id, last_attempt_at, last_success_at, last_error)
       VALUES (1, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         last_attempt_at = excluded.last_attempt_at,
         last_success_at = COALESCE(excluded.last_success_at, fetch_state.last_success_at),
         last_error = excluded.last_error`,
    )
    .bind(attemptAt, succeeded ? attemptAt : null, lastError)
    .run();
}
