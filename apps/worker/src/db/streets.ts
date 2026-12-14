import type { Street, Subqueue } from "@svitlomap/shared";

const MAX_STREETS = 20;

/** Every word must start some word of streets.search. instr avoids LIKE wildcards and D1's
 *  50-byte LIKE pattern limit, which long Cyrillic words would exceed. */
export async function searchStreets(db: D1Database, words: string[]): Promise<Street[]> {
  const where = words.map(() => "instr(' ' || search, ?) > 0").join(" AND ");
  const { results } = await db
    .prepare(
      `SELECT id, name, type FROM streets WHERE ${where}
       ORDER BY name, type, id LIMIT ${MAX_STREETS}`,
    )
    .bind(...words.map((word) => ` ${word}`))
    .all<Street>();
  return results;
}

export function findStreet(db: D1Database, id: number): Promise<Street | null> {
  return db.prepare("SELECT id, name, type FROM streets WHERE id = ?").bind(id).first<Street>();
}

/** Every listed house number on a street, display form, without repeats. */
export async function listHouses(db: D1Database, streetId: number): Promise<string[]> {
  const { results } = await db
    .prepare("SELECT DISTINCT house FROM houses WHERE street_id = ? ORDER BY house")
    .bind(streetId)
    .all<{ house: string }>();
  return results.map((row) => row.house);
}

export async function findHouse(
  db: D1Database,
  streetId: number,
  houseKey: string,
): Promise<
  { house: string; lat: number | null; lon: number | null; subqueues: Subqueue[] } | null
> {
  const { results } = await db
    .prepare(
      `SELECT house, subqueue, lat, lon FROM houses
       WHERE street_id = ? AND house_key = ? ORDER BY subqueue`,
    )
    .bind(streetId, houseKey)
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
