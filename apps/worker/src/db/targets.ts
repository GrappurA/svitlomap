// Lookups that check a report target exists where it is said to be.
import type { Point, Subqueue } from "@svitlomap/shared";
import { boxAround, type HousePoint } from "../reports/placement.ts";

const MAX_HOUSES = 1000;

/** Listed houses of these subqueues with a position near the point, nearest first. */
export async function findHousesNear(
  db: D1Database, point: Point, metres: number, subqueues: readonly Subqueue[],
): Promise<HousePoint[]> {
  if (!subqueues.length) return [];
  const box = boxAround(point, metres);
  const { results } = await db
    .prepare(
      `SELECT DISTINCT subqueue, lat, lon FROM houses
       WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
         AND subqueue IN (${subqueues.map(() => "?").join(", ")})
       ORDER BY (lat - ?) * (lat - ?) + (lon - ?) * (lon - ?) * ?
       LIMIT ${MAX_HOUSES}`,
    )
    .bind(
      box.minLat, box.maxLat, box.minLon, box.maxLon, ...subqueues,
      point.lat, point.lat, point.lon, point.lon, Math.cos(point.lat * (Math.PI / 180)) ** 2,
    )
    .all<HousePoint>();
  return results;
}

/** The position of an imported or user-added place. */
export async function findPlacePoint(db: D1Database, id: string): Promise<Point | null> {
  return db
    .prepare(
      `SELECT lat, lon FROM places WHERE id = ?
       UNION ALL SELECT lat, lon FROM user_places WHERE id = ?
       LIMIT 1`,
    )
    .bind(id, id)
    .first<Point>();
}
