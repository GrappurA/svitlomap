// The ГАВ warning of a city, as one row (table city_alerts).
import type { GavState } from "@svitlomap/shared";

export async function loadGav(
  db: D1Database, city: string,
): Promise<{ fetchedAt: string | null; state: GavState }> {
  const row = await db.prepare("SELECT fetched_at, state_json FROM city_alerts WHERE city = ?")
    .bind(city).first<{ fetched_at: string; state_json: string }>();
  if (!row) return { fetchedAt: null, state: {} };
  return { fetchedAt: row.fetched_at, state: JSON.parse(row.state_json) as GavState };
}

export async function saveGav(db: D1Database, city: string, at: string, state: GavState): Promise<void> {
  await db.prepare(`INSERT INTO city_alerts (city, fetched_at, state_json) VALUES (?, ?, ?)
      ON CONFLICT (city) DO UPDATE SET fetched_at = excluded.fetched_at, state_json = excluded.state_json`)
    .bind(city, at, JSON.stringify(state)).run();
}
