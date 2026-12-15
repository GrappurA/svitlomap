// The cron's schedule pushes: tomorrow, warnings before an outage, today changed. Each phone
// gets one push per event for all its lines. Never throws; logs no endpoint, key or line.
import { SCHEDULE_ALERTS } from "@svitlomap/shared";
import { type AlertDevice, loadAlertDevices } from "../db/alert-devices.ts";
import { deleteEndpointStatements } from "../db/alerts.ts";
import {
  loadSent, type SentRow, sentWriteStatement, unclaimSentStatements,
} from "../db/schedule-sent.ts";
import type { Env } from "../env.ts";
import { type Fetcher, sendPush } from "../push/send.ts";
import { sendAll } from "../push/send-all.ts";
import { loadVapid, publicVapidKey } from "../push/vapid.ts";
import { loadScheduleDays } from "./schedule-days.ts";
import { claimedMessage, type DevicePlan, type Planned, planDevice } from "./schedule-due.ts";

/** Warnings first (they cannot wait), then today's changes, then tomorrow; earliest first. */
const byUrgency = (a: Planned, b: Planned) => a.rank - b.rank || a.expiresAt - b.expiresAt;

function planAll(
  devices: readonly AlertDevice[], sent: readonly SentRow[],
  days: Parameters<typeof planDevice>[1], now: Date,
): DevicePlan {
  const rows = new Map<string, SentRow[]>();
  for (const row of sent) rows.set(row.deviceHash, [...(rows.get(row.deviceHash) ?? []), row]);
  const all: DevicePlan = { pushes: [], silent: [] };
  for (const device of devices) {
    const plan = planDevice(device, days, rows.get(device.deviceHash) ?? [], now);
    all.pushes.push(...plan.pushes);
    all.silent.push(...plan.silent);
  }
  all.pushes.sort(byUrgency);
  return all;
}

interface Claimed { planned: Planned; claim: string; won: boolean[] }

/**
 * Moves the baselines and claims the pushes this run may send, in one batch. A push whose
 * claims all lost (another run took them) is dropped.
 */
async function claimAll(
  db: D1Database, silent: DevicePlan["silent"], pushes: readonly Planned[], now: Date,
): Promise<Claimed[]> {
  const at = now.toISOString();
  const claims = pushes.map(() => crypto.randomUUID());
  const statements = [
    ...silent.map((write) => sentWriteStatement(db, write, null, at)),
    ...pushes.flatMap((planned, n) =>
      planned.writes.map((write) => sentWriteStatement(db, write, claims[n]!, at))),
  ];
  if (!statements.length) return [];
  const results = await db.batch(statements);
  let index = silent.length;
  return pushes.map((planned, n): Claimed => ({
    planned,
    claim: claims[n]!,
    won: planned.writes.map(() => (results[index++]?.results.length ?? 0) > 0),
  }));
}

async function run(db: D1Database, fetcher: Fetcher, env: Env, now: Date): Promise<void> {
  if (!publicVapidKey(env)) return;
  const devices = await loadAlertDevices(db);
  if (!devices.length) return;
  const [days, sent] = await Promise.all([loadScheduleDays(db, now), loadSent(db)]);
  const { pushes, silent } = planAll(devices, sent, days, now);

  // Most runs have nothing to send, so the key is read only for those that do.
  const vapid = pushes.length ? await loadVapid(env) : null;
  if (pushes.length && !vapid) return;

  const cap = SCHEDULE_ALERTS.pushesPerRun;
  if (pushes.length > cap) {
    // Nothing is written for the rest, so a later run sends them.
    console.warn(`schedule pushes: cap of ${cap} reached, ${pushes.length - cap} wait`);
  }
  const claimed = await claimAll(db, silent, pushes.slice(0, cap), now);

  const sending = claimed.flatMap(({ planned, claim, won }) => {
    const message = claimedMessage(planned, won);
    return message ? [{ planned, claim, won, message }] : [];
  });
  if (!vapid || !sending.length) return;
  const results = await sendAll(sending, ({ planned, message }) =>
    sendPush(fetcher, vapid, planned.device.subscription, message, now,
      Math.max(60, (planned.expiresAt - now.getTime()) / 1000)));

  // A failed push is retried by a later run; a gone subscription loses all its alerts.
  const cleanup = sending.flatMap(({ planned, claim, won }, index) => {
    if (results[index] !== "failed") return [];
    return planned.writes.filter((_, i) => won[i])
      .flatMap((write) => unclaimSentStatements(db, write, claim));
  });
  const gone = new Set(sending.filter((_, index) => results[index] === "gone")
    .map(({ planned }) => planned.device.subscription.endpoint));
  cleanup.push(...[...gone].flatMap((endpoint) => deleteEndpointStatements(db, endpoint)));
  if (cleanup.length) await db.batch(cleanup);
}

export async function sendSchedulePushes(
  db: D1Database, fetcher: Fetcher, env: Env, now: Date,
): Promise<void> {
  try {
    await run(db, fetcher, env, now);
  } catch (cause) {
    // Database and crypto errors carry no bound values; push errors are handled in sendPush.
    console.error("schedule pushes failed", cause instanceof Error ? cause.message : "error");
  }
}
