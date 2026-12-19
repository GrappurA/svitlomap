// Storing and removing return alerts, and the counts their limits need.
import type { AlertLine, PushSubscriptionData } from "@svitlomap/shared";

export async function countAlerts(
  db: D1Database, deviceHash: string, lineId: string,
): Promise<{ device: number; total: number }> {
  // The line being replaced does not count against either limit.
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS total, COALESCE(SUM(device_hash = ?), 0) AS device FROM alerts
       WHERE NOT (device_hash = ? AND line_id = ?)`,
    )
    .bind(deviceHash, deviceHash, lineId)
    .first<{ device: number; total: number }>();
  return { device: row?.device ?? 0, total: row?.total ?? 0 };
}

/**
 * Sending the same line again replaces it and renews it (confirmed_at); what was already sent
 * for it is kept.
 */
export function alertStatement(
  db: D1Database, deviceHash: string, line: AlertLine, subscription: PushSubscriptionData,
  at: string,
): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO alerts
       (device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth, created_at,
         confirmed_at, city)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9, ?10)
       ON CONFLICT (device_hash, line_id) DO UPDATE SET
         lat = excluded.lat, lon = excluded.lon, subqueues = excluded.subqueues,
         endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth,
         confirmed_at = excluded.confirmed_at, city = excluded.city`,
    )
    .bind(deviceHash, line.id, line.lat, line.lon, JSON.stringify(line.subqueues),
      subscription.endpoint, subscription.p256dh, subscription.auth, at, line.city ?? "lviv");
}

/** Removes one alert. Its sent rows hold no position and stay, so off and on cannot resend. */
export function deleteAlertStatement(
  db: D1Database, deviceHash: string, lineId: string,
): D1PreparedStatement {
  return db.prepare("DELETE FROM alerts WHERE device_hash = ? AND line_id = ?")
    .bind(deviceHash, lineId);
}

/** Removes every alert of a subscription the push service no longer has. */
export function deleteEndpointStatements(db: D1Database, endpoint: string): D1PreparedStatement[] {
  return [
    db.prepare(
      `DELETE FROM alert_sent WHERE (device_hash, line_id) IN
         (SELECT device_hash, line_id FROM alerts WHERE endpoint = ?)`,
    ).bind(endpoint),
    db.prepare("DELETE FROM alerts WHERE endpoint = ?").bind(endpoint),
  ];
}
