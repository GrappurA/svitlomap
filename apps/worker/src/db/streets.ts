import type { Street, Subqueue } from "@svitlomap/shared";

export function findStreet(db: D1Database, id: number, city: string): Promise<Street | null> {
  return db.prepare("SELECT id, name, type FROM streets WHERE id = ? AND city = ?").bind(id, city)
    .first<Street>();
}

/** Every listed house number on a street, display form, without repeats. */
export async function listHouses(db: D1Database, streetId: number, city: string): Promise<string[]> {
  const { results } = await db
    .prepare("SELECT DISTINCT house FROM houses WHERE street_id = ? AND city = ? ORDER BY house")
    .bind(streetId, city)
    .all<{ house: string }>();
  return results.map((row) => row.house);
}

export async function findHouse(
  db: D1Database,
  streetId: number,
  houseKey: string,
  city: string,
): Promise<
  { house: string; lat: number | null; lon: number | null; subqueues: Subqueue[] } | null
> {
  const { results } = await db
    .prepare(
      `SELECT house, subqueue, lat, lon FROM houses
       WHERE street_id = ? AND house_key = ? AND city = ? ORDER BY subqueue`,
    )
    .bind(streetId, houseKey, city)
    .all<{ house: string; subqueue: Subqueue; lat: number | null; lon: number | null }>();
  const first = results[0];
  if (!first) return null;
  // One address has a row per subqueue; any of them may carry the coordinates.
  const located = results.find((row) => row.lat !== null && row.lon !== null);
  return {
    house: first.house,
    lat: located?.lat ?? null,
    lon: located?.lon ?? null,
    subqueues: results.map((row) => row.subqueue),
  };
}
