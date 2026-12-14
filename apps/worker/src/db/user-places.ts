// Storing added places. Reading them is part of the report feed (reports.ts).
import type { MapPlace } from "@svitlomap/shared";

export function userPlaceStatement(
  db: D1Database, place: MapPlace, deviceHash: string, at: string,
): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO user_places
       (id, name, category, lat, lon, subqueues, device_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(place.id, place.name, place.category, place.lat, place.lon,
      JSON.stringify(place.subqueues), deviceHash, at);
}
