// The company's outage lists of a city, as one row (table city_outages).
import type { OutageNotice, OutagesAnswer } from "@svitlomap/shared";
import type { OurStreet } from "../voe/street-match.ts";

const IDS_PER_QUERY = 80; // D1 binds at most 100 values

export async function loadOutages(db: D1Database, city: string): Promise<OutagesAnswer> {
  const row = await db.prepare("SELECT fetched_at, notices_json FROM city_outages WHERE city = ?")
    .bind(city).first<{ fetched_at: string; notices_json: string }>();
  if (!row) return { fetchedAt: null, notices: [] };
  return { fetchedAt: row.fetched_at, notices: JSON.parse(row.notices_json) as OutageNotice[] };
}

export async function saveOutages(
  db: D1Database, city: string, at: string, hash: string, notices: readonly OutageNotice[],
): Promise<void> {
  await db.prepare(`INSERT INTO city_outages (city, fetched_at, source_hash, notices_json) VALUES (?, ?, ?, ?)
      ON CONFLICT (city) DO UPDATE SET fetched_at = excluded.fetched_at,
        source_hash = excluded.source_hash, notices_json = excluded.notices_json`)
    .bind(city, at, hash, JSON.stringify(notices)).run();
}

/** Marks the stored copy as read now when it was made from the same rows; false when it was not. */
export async function touchOutages(db: D1Database, city: string, at: string, hash: string): Promise<boolean> {
  const row = await db
    .prepare("UPDATE city_outages SET fetched_at = ? WHERE city = ? AND source_hash = ? RETURNING city")
    .bind(at, city, hash).first();
  return row !== null;
}

export async function cityStreets(db: D1Database, city: string): Promise<OurStreet[]> {
  const { results } = await db.prepare("SELECT id, name, type FROM streets WHERE city = ?")
    .bind(city).all<OurStreet>();
  return results;
}

/** «street id/house key» → position, for every placed house of these streets. */
export async function housePositions(
  db: D1Database, city: string, streetIds: readonly number[],
): Promise<Map<string, [number, number]>> {
  const found = new Map<string, [number, number]>();
  for (let start = 0; start < streetIds.length; start += IDS_PER_QUERY) {
    const ids = streetIds.slice(start, start + IDS_PER_QUERY);
    const { results } = await db.prepare(`SELECT street_id, house_key, lat, lon FROM houses
        WHERE street_id IN (${ids.map(() => "?").join(", ")}) AND city = ? AND lat IS NOT NULL AND lon IS NOT NULL`)
      .bind(...ids, city).all<{ street_id: number; house_key: string; lat: number; lon: number }>();
    for (const row of results) found.set(`${row.street_id}/${row.house_key}`, [row.lat, row.lon]);
  }
  return found;
}
