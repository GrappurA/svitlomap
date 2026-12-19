// Every phone with alerts on, for schedule pushes: its lines and one push subscription.
import { ALERT_LIMITS, type LineSubqueues } from "@svitlomap/shared";
import { cityKey } from "../alerts/city-days.ts";
import { alertSubqueues } from "../alerts/due.ts";
import type { Subscription } from "../push/send.ts";

export interface AlertDevice {
  deviceHash: string;
  subscription: Subscription;  // of its most recently confirmed line
  lines: LineSubqueues[];      // ordered by line ID
}

interface Row {
  deviceHash: string; lineId: string; subqueues: string; endpoint: string; p256dh: string;
  auth: string; city: string;
}

/**
 * Lines with a position or without: schedule pushes need only the subqueues, keyed by city
 * (city-days.ts).
 */
export async function loadAlertDevices(db: D1Database): Promise<AlertDevice[]> {
  const { results } = await db
    .prepare(
      `SELECT device_hash AS deviceHash, line_id AS lineId, subqueues, endpoint, p256dh, auth, city
       FROM alerts ORDER BY device_hash, confirmed_at DESC, line_id LIMIT ${ALERT_LIMITS.totalAlerts}`,
    )
    .all<Row>();
  const devices = new Map<string, AlertDevice>();
  for (const row of results) {
    const subqueues = alertSubqueues(row.subqueues).map((s) => cityKey(row.city, s));
    let device = devices.get(row.deviceHash);
    if (!device) {
      const { endpoint, p256dh, auth } = row;
      device = { deviceHash: row.deviceHash, subscription: { endpoint, p256dh, auth }, lines: [] };
      devices.set(row.deviceHash, device);
    }
    if (subqueues.length) device.lines.push({ lineId: row.lineId, subqueues });
  }
  for (const device of devices.values()) {
    device.lines.sort((a, b) => (a.lineId < b.lineId ? -1 : a.lineId > b.lineId ? 1 : 0));
  }
  return [...devices.values()].filter((device) => device.lines.length);
}
