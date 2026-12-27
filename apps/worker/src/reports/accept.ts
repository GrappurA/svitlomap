// Checks a parsed report against the data and the limits, then stores it.
// The phone position is used for distance checks here and goes no further.
import {
  distanceM, type Point, REPORT_LIMITS, REPORT_RULES, type ReportError, type ReportRequest,
} from "@svitlomap/shared";
import { countHits, hitStatement } from "../db/rate.ts";
import { countTry } from "../db/rate-tries.ts";
import { placeStatement, powerStatement, recentPowerReports } from "../db/reports.ts";
import { findHousesNear, findPlacePoint } from "../db/targets.ts";
import type { Keys } from "./keys.ts";
import { buildingSpots, lineSpots, onCooldown, type PowerSpot } from "./placement.ts";

const HOUR = 60 * 60 * 1000;

const near = (phone: Point, target: Point) => distanceM(phone, target) <= REPORT_RULES.radiusM;

async function overHourlyCaps(db: D1Database, keys: Keys, now: Date): Promise<boolean> {
  const since = new Date(now.getTime() - HOUR).toISOString();
  const [device, ip] = await Promise.all([
    countHits(db, keys.deviceHash, "report", since),
    countHits(db, keys.ipHash, "report", since),
  ]);
  return device >= REPORT_LIMITS.deviceReportsPerHour || ip >= REPORT_LIMITS.ipReportsPerHour;
}

/** The rows a power report would add, or why it is refused. */
async function powerSpots(
  db: D1Database, { phone, target }: ReportRequest,
): Promise<PowerSpot[] | ReportError> {
  if (target.type === "building") {
    if (!near(phone, target)) return "too_far";
    const houses = await findHousesNear(db, target, REPORT_RULES.houseMatchM, target.subqueues);
    return buildingSpots(target, houses) ?? "not_found";
  }
  if (target.type === "line") {
    const houses = await findHousesNear(db, phone, REPORT_RULES.radiusM, target.subqueues);
    return lineSpots(phone, target.subqueues, houses) ?? "not_found";
  }
  throw new Error("not a power target");
}

/** The power spots stored (none for a report on a place), or why the report was refused. */
export async function acceptReport(
  db: D1Database, request: ReportRequest, keys: Keys, now: Date,
): Promise<ReportError | PowerSpot[]> {
  // Every try is counted, the network first: made-up phone IDs cost nothing once it is over.
  if (!(await countTry(db, keys.ipHash, REPORT_LIMITS.ipTriesPerHour, now))) return "rate_limited";
  if (!(await countTry(db, keys.deviceHash, REPORT_LIMITS.deviceTriesPerHour, now))) {
    return "rate_limited";
  }
  if (await overHourlyCaps(db, keys, now)) return "rate_limited";
  const at = now.toISOString();
  const { deviceHash } = keys;
  let rows: D1PreparedStatement[];
  let stored: PowerSpot[] = [];

  if (request.target.type === "place" || request.target.type === "crowd") {
    const place = await findPlacePoint(db, request.target.placeId);
    if (!place) return "not_found";
    if (!near(request.phone, place)) return "too_far";
    const kind = request.target.type === "crowd" ? "crowd" : "socket";
    rows = [
      placeStatement(db, kind, request.target.placeId, place, request.value, deviceHash, at),
    ];
  } else {
    const spots = await powerSpots(db, request);
    if (typeof spots === "string") return spots;
    const since = new Date(now.getTime() - REPORT_LIMITS.spotCooldownMs).toISOString();
    if (onCooldown(spots, await recentPowerReports(db, deviceHash, since), now)) {
      return "rate_limited";
    }
    rows = spots.map((spot) => powerStatement(db, spot, request.value, deviceHash, at));
    stored = spots;
  }

  // One hit per key however many rows: a report on several subqueues counts once.
  await db.batch([
    ...rows,
    hitStatement(db, keys.deviceHash, "report", at),
    hitStatement(db, keys.ipHash, "report", at),
  ]);
  return stored;
}
