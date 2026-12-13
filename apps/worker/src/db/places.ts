import type { Place } from "@svitlomap/shared";
import type { Bbox } from "../http/params.ts";

export const MAX_PLACES = 500;
const LON_SCALE = 0.42; // cos(49.84 deg) squared: degrees of longitude are shorter in Lviv

/** When there are more than the cap, keeps those nearest the middle of the box. */
export async function findPlaces(db: D1Database, box: Bbox): Promise<Place[]> {
  const lat = (box.minLat + box.maxLat) / 2;
  const lon = (box.minLon + box.maxLon) / 2;
  const { results } = await db
    .prepare(
      `SELECT id, name, category, lat, lon, opening_hours AS openingHours, source FROM places
       WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
       ORDER BY (lat - ?) * (lat - ?) + (lon - ?) * (lon - ?) * ${LON_SCALE}, id
       LIMIT ${MAX_PLACES}`,
    )
    .bind(box.minLat, box.maxLat, box.minLon, box.maxLon, lat, lat, lon, lon)
    .all<Place>();
  return results;
}
