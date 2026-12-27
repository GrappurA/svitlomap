// Storing reports and reading the ones that can still count.
import type { Point, ReportValue } from "@svitlomap/shared";
import type { PowerSpot, RecentReport } from "../reports/placement.ts";

export const FEED_CAPS = { power: 2000, sockets: 1000, crowds: 1000, places: 1000 } as const;

export interface PowerRow {
  subqueue: string | null; buildingId: number | null; lat: number; lon: number;
  value: ReportValue; deviceHash: string; at: string;
}
export interface SocketRow { placeId: string; value: ReportValue; at: string }
export interface UserPlaceRow {
  id: string; name: string; category: string; lat: number; lon: number; subqueues: string;
}

/** The device's power reports since a time, to check the spot cooldown. */
export async function recentPowerReports(
  db: D1Database, deviceHash: string, since: string,
): Promise<RecentReport[]> {
  const { results } = await db
    .prepare(
      `SELECT subqueue, building_id AS buildingId, lat, lon, created_at AS createdAt
       FROM reports WHERE device_hash = ? AND kind = 'power' AND created_at > ?
       LIMIT 200`,
    )
    .bind(deviceHash, since)
    .all<RecentReport>();
  return results;
}

const INSERT = `INSERT INTO reports
  (kind, value, subqueue, building_id, lat, lon, place_id, device_hash, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export function powerStatement(
  db: D1Database, spot: PowerSpot, value: ReportValue, deviceHash: string, at: string,
): D1PreparedStatement {
  return db.prepare(INSERT).bind(
    "power", value, spot.subqueue, spot.buildingId, spot.lat, spot.lon, null, deviceHash, at);
}

export function placeStatement(
  db: D1Database, kind: "socket" | "crowd", placeId: string, place: Point, value: ReportValue, deviceHash: string,
  at: string,
): D1PreparedStatement {
  return db.prepare(INSERT).bind(
    kind, value, null, null, place.lat, place.lon, placeId, deviceHash, at);
}

/** Newest first, so that a cap drops the oldest. */
export async function loadFeedRows(
  db: D1Database, powerSince: string, socketSince: string, crowdSince: string,
) {
  const [power, sockets, crowds, places] = await db.batch<unknown>([
    db.prepare(
      `SELECT subqueue, building_id AS buildingId, lat, lon, value, device_hash AS deviceHash,
         created_at AS at
       FROM reports WHERE kind = 'power' AND created_at >= ?
       ORDER BY created_at DESC, id LIMIT ${FEED_CAPS.power}`,
    ).bind(powerSince),
    db.prepare(
      `SELECT place_id AS placeId, value, created_at AS at
       FROM reports WHERE kind = 'socket' AND created_at >= ?
       ORDER BY created_at DESC, id LIMIT ${FEED_CAPS.sockets}`,
    ).bind(socketSince),
    db.prepare(
      `SELECT place_id AS placeId, value, created_at AS at
       FROM reports WHERE kind = 'crowd' AND created_at >= ?
       ORDER BY created_at DESC, id LIMIT ${FEED_CAPS.crowds}`,
    ).bind(crowdSince),
    db.prepare(
      `SELECT id, name, category, lat, lon, subqueues FROM user_places
       ORDER BY created_at DESC, id LIMIT ${FEED_CAPS.places}`,
    ),
  ]);
  return {
    power: power!.results as PowerRow[],
    sockets: sockets!.results as SocketRow[],
    crowds: crowds!.results as SocketRow[],
    places: places!.results as UserPlaceRow[],
  };
}
