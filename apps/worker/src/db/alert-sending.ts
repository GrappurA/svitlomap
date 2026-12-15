// What sending return alerts reads, and the claim that makes each message go once.
import { ALERT_LIMITS } from "@svitlomap/shared";
import type { PowerRow } from "./reports.ts";

export interface Box { minLat: number; maxLat: number; minLon: number; maxLon: number }

export interface AlertRow {
  deviceHash: string; lineId: string; lat: number; lon: number; subqueues: string;
  endpoint: string; p256dh: string; auth: string;
}

const MAX_REPORTS = 2000;

export async function findAlertsIn(db: D1Database, box: Box): Promise<AlertRow[]> {
  const { results } = await db
    .prepare(
      `SELECT device_hash AS deviceHash, line_id AS lineId, lat, lon, subqueues, endpoint,
         p256dh, auth
       FROM alerts WHERE lat IS NOT NULL AND lon IS NOT NULL
         AND lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
       LIMIT ${ALERT_LIMITS.totalAlerts}`,
    )
    .bind(box.minLat, box.maxLat, box.minLon, box.maxLon)
    .all<AlertRow>();
  return results;
}

/** When each line and subqueue in the box last got a message, keyed by sentKey. */
export async function sentIn(db: D1Database, box: Box): Promise<Map<string, string>> {
  const { results } = await db
    .prepare(
      `SELECT s.device_hash AS deviceHash, s.line_id AS lineId, s.subqueue, s.sent_at AS sentAt
       FROM alert_sent s JOIN alerts a ON a.device_hash = s.device_hash AND a.line_id = s.line_id
       WHERE a.lat BETWEEN ? AND ? AND a.lon BETWEEN ? AND ?`,
    )
    .bind(box.minLat, box.maxLat, box.minLon, box.maxLon)
    .all<{ deviceHash: string; lineId: string; subqueue: string; sentAt: string }>();
  return new Map(results.map((row) =>
    [sentKey(row.deviceHash, row.lineId, row.subqueue), row.sentAt]));
}

export const sentKey = (deviceHash: string, lineId: string, subqueue: string) =>
  `${deviceHash} ${lineId} ${subqueue}`;

/** Power reports in the box since a time, newest first. */
export async function powerRowsIn(db: D1Database, box: Box, since: string): Promise<PowerRow[]> {
  const { results } = await db
    .prepare(
      `SELECT subqueue, building_id AS buildingId, lat, lon, value, device_hash AS deviceHash,
         created_at AS at
       FROM reports WHERE kind = 'power' AND created_at >= ?
         AND lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
       ORDER BY created_at DESC, id LIMIT ${MAX_REPORTS}`,
    )
    .bind(since, box.minLat, box.maxLat, box.minLon, box.maxLon)
    .all<PowerRow>();
  return results;
}

export interface ReturnClaimKey {
  deviceHash: string; lineId: string; subqueue: string;
  id: string;        // random, so a restore can tell its own claim from a later one
}

export interface Claim extends ReturnClaimKey {
  offAt: string;     // a message goes only if the last one is older than this
  latestOk: string;  // and not newer than this (one an hour)
  at: string;
}

/**
 * Records a message as sent, keeping the previous time, unless one was sent at or after `offAt`
 * or after `latestOk`. One statement, so of two concurrent claims only one returns a row.
 */
export function claimStatement(db: D1Database, claim: Claim): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO alert_sent (device_hash, line_id, subqueue, sent_at, prev_sent_at, claim)
       SELECT ?1, ?2, ?3, ?4, NULL, ?5
       WHERE EXISTS (SELECT 1 FROM alerts WHERE device_hash = ?1 AND line_id = ?2)
       ON CONFLICT (device_hash, line_id, subqueue) DO UPDATE SET
         prev_sent_at = alert_sent.sent_at, sent_at = excluded.sent_at, claim = excluded.claim
         WHERE alert_sent.sent_at < ?6 AND alert_sent.sent_at <= ?7
       RETURNING sent_at`,
    )
    .bind(claim.deviceHash, claim.lineId, claim.subqueue, claim.at, claim.id, claim.offAt,
      claim.latestOk);
}

/**
 * Undoes a claim whose push failed, so a later report retries: back to the previous time, or no
 * row if there was none. Does nothing once another claim has replaced it.
 */
export function unclaimStatements(
  db: D1Database, claim: ReturnClaimKey,
): D1PreparedStatement[] {
  const key = "device_hash = ?1 AND line_id = ?2 AND subqueue = ?3 AND claim = ?4";
  const bind = [claim.deviceHash, claim.lineId, claim.subqueue, claim.id];
  return [
    db.prepare(`DELETE FROM alert_sent WHERE ${key} AND prev_sent_at IS NULL`).bind(...bind),
    db.prepare(
      `UPDATE alert_sent SET sent_at = prev_sent_at, prev_sent_at = NULL, claim = NULL
       WHERE ${key}`,
    ).bind(...bind),
  ];
}
