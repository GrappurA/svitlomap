// Lookups that check a report target exists where it is said to be.
import type { Point, Subqueue } from "@svitlomap/shared";
import { boxAround, type HousePoint } from "../reports/placement.ts";

const MAX_HOUSES = 1000;
const STRIP_PER_DEGREE = 1000; // the index houses_strip: strips of 0.001° of longitude (about 70 m)

/** The strip numbers a longitude range touches. Service areas have positive longitudes only. */
export function stripsBetween(minLon: number, maxLon: number): number[] {
  const first = Math.floor(minLon * STRIP_PER_DEGREE);
  const last = Math.floor(maxLon * STRIP_PER_DEGREE);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

/** Listed houses of these subqueues with a position near the point, nearest first. */
export async function findHousesNear(
  db: D1Database, point: Point, metres: number, subqueues: readonly Subqueue[],
): Promise<HousePoint[]> {
  if (!subqueues.length) return [];
  const box = boxAround(point, metres);
  const strips = stripsBetween(box.minLon, box.maxLon);
  const { results } = await db
    .prepare(
      `SELECT DISTINCT subqueue, lat, lon FROM houses
       WHERE CAST(lon * 1000 AS INTEGER) IN (${strips.map(() => "?").join(", ")})
         AND lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
         AND subqueue IN (${subqueues.map(() => "?").join(", ")})
       ORDER BY (lat - ?) * (lat - ?) + (lon - ?) * (lon - ?) * ?
       LIMIT ${MAX_HOUSES}`,
    )
    .bind(
      ...strips, box.minLat, box.maxLat, box.minLon, box.maxLon, ...subqueues,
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
