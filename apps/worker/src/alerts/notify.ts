// After an accepted «є» report: push a return message to alerts near it that it confirms.
// Runs in the background; it never throws, and logs no endpoint, key or position.
import {
  cityForPoint, DATA_CITIES, DEFAULT_CITY, isStale, kyivDate, type Point, REPORT_RULES,
  RETURN_RULES, type ScheduleGroups,
} from "@svitlomap/shared";
import {
  type Claim, claimStatement, findAlertsIn, powerRowsIn, sentIn,
} from "../db/alert-sending.ts";
import { loadSchedule } from "../db/schedules.ts";
import { tryLoad } from "../db/try-load.ts";
import type { Env } from "../env.ts";
import type { PushJob } from "../push/job.ts";
import { dispatchPushes } from "../push/queue.ts";
import type { Fetcher } from "../push/send.ts";
import { publicVapidKey } from "../push/vapid.ts";
import { buildFeed } from "../reports/feed.ts";
import type { PowerSpot } from "../reports/placement.ts";
import { boxAroundAll, type Due, dueReturns, type NewSpot } from "./due.ts";
import { ALERT_TIMES } from "./settings.ts";

/**
 * Today's outages in the city of the report, or null when the stored copy is missing or stale
 * (unknown, as elsewhere). Reports of one run are at one spot, so one city.
 */
async function currentGroups(db: D1Database, at: Point, now: Date): Promise<ScheduleGroups | null> {
  const city = cityForPoint(at, DATA_CITIES)?.id ?? DEFAULT_CITY;
  const { value: schedule } = await tryLoad(loadSchedule(db, kyivDate(now), city));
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
  if (!publicVapidKey(env)) return;

  // An alert is affected only within reach of the report; its reports within reach of it.
  const alertBox = boxAroundAll(fresh, REPORT_RULES.radiusM);
  const alerts = await findAlertsIn(db, alertBox);
  if (!alerts.length) return;
  const since = new Date(now.getTime() - RETURN_RULES.offMemoryMs).toISOString();
  const [rows, sent, groups] = await Promise.all([
    powerRowsIn(db, boxAroundAll(fresh, 2 * REPORT_RULES.radiusM), since),
    sentIn(db, alertBox),
    currentGroups(db, fresh[0]!, now),
  ]);
  const reports = buildFeed({ power: rows, sockets: [], crowds: [], places: [] }).power;
  const claimed = await claimAll(db, dueReturns(alerts, fresh, reports, groups, sent, now), now);

  await dispatchPushes(env, fetcher, claimed.map(({ alert, message, claim }): PushJob => ({
    subscription: { endpoint: alert.endpoint, p256dh: alert.p256dh, auth: alert.auth },
    payload: message,
    expiresAt: now.getTime() + ALERT_TIMES.returnKeepMs,
    claim: {
      table: "return", id: claim.id, deviceHash: claim.deviceHash, lineId: claim.lineId,
      subqueue: claim.subqueue,
    },
  })), now);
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
