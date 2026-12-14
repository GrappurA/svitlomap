// Pure rules: where a power report is stored and whether a device has just reported the spot.
import {
  distanceM, type Point, REPORT_LIMITS, REPORT_RULES, type Subqueue,
} from "@svitlomap/shared";

/** A listed house with a position. */
export interface HousePoint extends Point { subqueue: Subqueue }

/** One stored power row, before the value, device and time are added. */
export interface PowerSpot extends Point { subqueue: Subqueue | null; buildingId: number | null }

/** A power report the device made recently. */
export interface RecentReport extends PowerSpot { createdAt: string }

/** Rows for a tapped building, or null when a subqueue has no listed house near it. */
export function buildingSpots(
  target: Point & { buildingId: number; subqueues: readonly Subqueue[] },
  houses: readonly HousePoint[],
): PowerSpot[] | null {
  const { buildingId, lat, lon, subqueues } = target;
  if (!subqueues.length) return [{ subqueue: null, buildingId, lat, lon }];
  const listed = subqueues.every((subqueue) => houses.some((house) =>
    house.subqueue === subqueue && distanceM(house, target) <= REPORT_RULES.houseMatchM));
  return listed ? subqueues.map((subqueue) => ({ subqueue, buildingId, lat, lon })) : null;
}

/**
 * Rows for a saved line: the nearest listed house of the line's subqueues within reach of the
 * phone, one row per line subqueue listed at that position. Null when there is none.
 */
export function lineSpots(
  phone: Point, subqueues: readonly Subqueue[], houses: readonly HousePoint[],
): PowerSpot[] | null {
  let nearest: HousePoint | null = null;
  let best: number = REPORT_RULES.radiusM;
  for (const house of houses) {
    if (!subqueues.includes(house.subqueue)) continue;
    const distance = distanceM(house, phone);
    if (distance <= best) [nearest, best] = [house, distance];
  }
  if (!nearest) return null;
  const { lat, lon } = nearest;
  const here = subqueues.filter((subqueue) => houses.some((house) =>
    house.subqueue === subqueue && house.lat === lat && house.lon === lon));
  return here.map((subqueue) => ({ subqueue, buildingId: null, lat, lon }));
}

/** Whether a new report repeats a spot the device reported within the cooldown. */
export function onCooldown(
  spots: readonly PowerSpot[], recent: readonly RecentReport[], now: Date,
): boolean {
  const since = new Date(now.getTime() - REPORT_LIMITS.spotCooldownMs).toISOString();
  return recent.some((old) => old.createdAt > since && spots.some((spot) =>
    spot.subqueue === null
      ? old.subqueue === null && old.buildingId === spot.buildingId
      : old.subqueue === spot.subqueue && distanceM(old, spot) <= REPORT_RULES.radiusM));
}

/** A box around a point, in degrees, at least `metres` from it on every side. */
export function boxAround(point: Point, metres: number) {
  const dLat = (metres * 1.1) / 111_320; // a margin over the flat-earth distance
  const dLon = dLat / Math.cos(point.lat * (Math.PI / 180));
  return {
    minLat: point.lat - dLat, maxLat: point.lat + dLat,
    minLon: point.lon - dLon, maxLon: point.lon + dLon,
  };
}
