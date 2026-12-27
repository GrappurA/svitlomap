// How the hours source of a city other than Lviv went (table city_fetch_state).
export interface CityFetchState {
  lastSuccessAt: string | null;
  failCount: number;           // failed runs in a row
  failingSince: string | null; // the first of them, ISO 8601 UTC
  alarmDay: string | null;     // Kyiv day of the last email to the owner
  etags: Record<string, string> | null;
  lastError: string | null;    // the last saved run's reason; saving takes it as its own argument
}

interface Row {
  last_success_at: string | null; fail_count: number; failing_since: string | null;
  alarm_day: string | null; etags_json: string | null; last_error: string | null;
}

function readEtags(text: string | null): Record<string, string> | null {
  try {
    const value: unknown = text ? JSON.parse(text) : null;
    return value && typeof value === "object" ? (value as Record<string, string>) : null;
  } catch {
    return null;
  }
}

export async function loadCityFetchState(db: D1Database, city: string): Promise<CityFetchState> {
  const row = await db
    .prepare(`SELECT last_success_at, fail_count, failing_since, alarm_day, etags_json,
      last_error FROM city_fetch_state WHERE city = ?`)
    .bind(city)
    .first<Row>();
  return {
    lastSuccessAt: row?.last_success_at ?? null, failCount: row?.fail_count ?? 0,
    failingSince: row?.failing_since ?? null, alarmDay: row?.alarm_day ?? null,
    etags: readEtags(row?.etags_json ?? null), lastError: row?.last_error ?? null,
  };
}

/** When a city's source was last tried and why it failed; null reason: that run was fine. */
export async function loadLastRun(
  db: D1Database, city: string,
): Promise<{ attemptAt: string | null; error: string | null }> {
  const row = await db
    .prepare("SELECT last_attempt_at, last_error FROM city_fetch_state WHERE city = ?")
    .bind(city)
    .first<{ last_attempt_at: string | null; last_error: string | null }>();
  return { attemptAt: row?.last_attempt_at ?? null, error: row?.last_error ?? null };
}

export async function saveCityFetchState(
  db: D1Database, city: string, attemptAt: string, error: string | null, state: CityFetchState,
): Promise<void> {
  await db
    .prepare(`INSERT INTO city_fetch_state (city, last_attempt_at, last_success_at, last_error,
        fail_count, failing_since, alarm_day, etags_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (city) DO UPDATE SET last_attempt_at = excluded.last_attempt_at,
        last_success_at = excluded.last_success_at, last_error = excluded.last_error,
        fail_count = excluded.fail_count, failing_since = excluded.failing_since,
        alarm_day = excluded.alarm_day, etags_json = excluded.etags_json`)
    .bind(city, attemptAt, state.lastSuccessAt, error, state.failCount, state.failingSince,
      state.alarmDay, state.etags ? JSON.stringify(state.etags) : null)
    .run();
}

/** Marks the stored copies as checked now: unchanged files still count as fresh. */
export async function touchSchedules(
  db: D1Database, city: string, dates: readonly string[], at: string,
): Promise<void> {
  await db
    .prepare(`UPDATE schedules SET fetched_at = ? WHERE city = ? AND date IN (${
      dates.map(() => "?").join(", ")})`)
    .bind(at, city, ...dates)
    .run();
}
