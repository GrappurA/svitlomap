// Checks the limits, gives a new place the subqueues around it, and stores it.
import {
  distanceM, type MapPlace, type PlaceRequest, type Point, REPORT_LIMITS, REPORT_RULES,
  type ReportError, type Subqueue, SUBQUEUES,
} from "@svitlomap/shared";
import { countHits, hitStatement } from "../db/rate.ts";
import { findHousesNear } from "../db/targets.ts";
import { userPlaceStatement } from "../db/user-places.ts";
import type { Keys } from "../reports/keys.ts";

async function overDailyCaps(db: D1Database, keys: Keys, now: Date): Promise<boolean> {
  const since = new Date(now.getTime() - REPORT_LIMITS.placeWindowMs).toISOString();
  const [device, ip] = await Promise.all([
    countHits(db, keys.deviceHash, "place", since),
    countHits(db, keys.ipHash, "place", since),
  ]);
  return device >= REPORT_LIMITS.devicePlacesPerDay || ip >= REPORT_LIMITS.ipPlacesPerDay;
}

/** Subqueues of the listed houses at the point; none is fine. */
async function subqueuesAt(db: D1Database, point: Point): Promise<Subqueue[]> {
  const houses = await findHousesNear(db, point, REPORT_RULES.placeSubqueueM, SUBQUEUES);
  const near = houses.filter((house) => distanceM(house, point) <= REPORT_RULES.placeSubqueueM);
  return SUBQUEUES.filter((subqueue) => near.some((house) => house.subqueue === subqueue));
}

export async function acceptPlace(
  db: D1Database, request: PlaceRequest, keys: Keys, now: Date,
): Promise<MapPlace | ReportError> {
  if (await overDailyCaps(db, keys, now)) return "rate_limited";
  const { name, category, lat, lon } = request;
  const place: MapPlace = {
    id: `user:${crypto.randomUUID()}`, name, category, lat, lon, openingHours: null,
    source: "user", subqueues: await subqueuesAt(db, { lat, lon }), generator: false,
  };
  const at = now.toISOString();
  await db.batch([
    userPlaceStatement(db, place, keys.deviceHash, at),
    hitStatement(db, keys.deviceHash, "place", at),
    hitStatement(db, keys.ipHash, "place", at),
  ]);
  return place;
}
