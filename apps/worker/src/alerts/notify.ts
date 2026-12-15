// After an accepted «є» report: push a return message to alerts near it that it confirms.
// Runs in the background; it never throws, and logs no endpoint, key or position.
import {
  isStale, kyivDate, REPORT_RULES, RETURN_RULES, type ScheduleGroups,
} from "@svitlomap/shared";
import {
  type Claim, claimStatement, findAlertsIn, powerRowsIn, sentIn, unclaimStatements,
} from "../db/alert-sending.ts";
import { deleteEndpointStatements } from "../db/alerts.ts";
import { loadSchedule } from "../db/schedules.ts";
import { tryLoad } from "../db/try-load.ts";
import type { Env } from "../env.ts";
import { type Fetcher, sendPush } from "../push/send.ts";
import { sendAll } from "../push/send-all.ts";
import { loadVapid } from "../push/vapid.ts";
import { buildFeed } from "../reports/feed.ts";
import type { PowerSpot } from "../reports/placement.ts";
import { boxAroundAll, type Due, dueReturns, type NewSpot } from "./due.ts";
import { ALERT_TIMES } from "./settings.ts";

/** Today's outages, or null when the stored copy is missing or stale (unknown, as elsewhere). */
async function currentGroups(db: D1Database, now: Date): Promise<ScheduleGroups | null> {
  const { value: schedule } = await tryLoad(loadSchedule(db, kyivDate(now)));
  return schedule && !isStale(schedule.fetchedAt, now) ? schedule.groups : null;
}

type Claimed = Due & { claim: Claim };

/** Due messages this run may send: of concurrent runs, only one claims each. */
async function claimAll(db: D1Database, due: readonly Due[], now: Date): Promise<Claimed[]> {
  if (!due.length) return [];
  const latestOk = new Date(now.getTime() - ALERT_TIMES.minGapMs).toISOString();
  const all = due.map((item): Claimed => ({
    ...item,
    claim: {
      deviceHash: item.alert.deviceHash, lineId: item.alert.lineId, subqueue: item.subqueue,
      id: crypto.randomUUID(), offAt: new Date(item.offAt).toISOString(), latestOk,
      at: now.toISOString(),
    },
  }));
  const results = await db.batch(all.map(({ claim }) => claimStatement(db, claim)));
  return all.filter((_, index) => (results[index]?.results.length ?? 0) > 0);
}

async function run(
  db: D1Database, fetcher: Fetcher, env: Env, spots: readonly PowerSpot[], now: Date,
): Promise<void> {
  const fresh = spots.flatMap(({ lat, lon, subqueue }): NewSpot[] =>
    subqueue ? [{ lat, lon, subqueue }] : []);
  if (!fresh.length) return;
  const vapid = await loadVapid(env);
  if (!vapid) return;

  // An alert is affected only within reach of the report; its reports within reach of it.
  const alertBox = boxAroundAll(fresh, REPORT_RULES.radiusM);
  const alerts = await findAlertsIn(db, alertBox);
  if (!alerts.length) return;
  const since = new Date(now.getTime() - RETURN_RULES.offMemoryMs).toISOString();
  const [rows, sent, groups] = await Promise.all([
    powerRowsIn(db, boxAroundAll(fresh, 2 * REPORT_RULES.radiusM), since),
    sentIn(db, alertBox),
    currentGroups(db, now),
  ]);
  const reports = buildFeed({ power: rows, sockets: [], places: [] }).power;
  const claimed = await claimAll(db, dueReturns(alerts, fresh, reports, groups, sent, now), now);

  const results = await sendAll(claimed, ({ alert, message }) =>
    sendPush(fetcher, vapid, alert, message, now));
  // A failed push does not use up the outage; a gone subscription loses all its alerts.
  const failed = claimed.filter((_, index) => results[index] === "failed");
  const gone = new Set(claimed.filter((_, index) => results[index] === "gone")
    .map(({ alert }) => alert.endpoint));
  const cleanup = [
    ...failed.flatMap(({ claim }) => unclaimStatements(db, claim)),
    ...[...gone].flatMap((endpoint) => deleteEndpointStatements(db, endpoint)),
  ];
  if (cleanup.length) await db.batch(cleanup);
}

export async function notifyReturns(
  db: D1Database, fetcher: Fetcher, env: Env, spots: readonly PowerSpot[], now: Date,
): Promise<void> {
  try {
    await run(db, fetcher, env, spots, now);
  } catch (cause) {
    // Database and crypto errors carry no bound values; push errors are handled in sendPush.
    console.error("alert sending failed", cause instanceof Error ? cause.message : "error");
  }
}
