// Pure: a tapped building from its pieces read back from the map, and what a report on it is.
// Its position is the middle of the joint bounding box of its pieces, as for overrides
// (override-samples.ts): never the phone's position.
import type { ReportTarget, Subqueue } from "@svitlomap/shared";
import { boxOf, parseQ, type QueriedFeature } from "./override-samples.ts";

export interface TappedBuilding {
  id: number;
  subqueues: Subqueue[];   // empty: no subqueue known (grey)
  lat: number;
  lon: number;
  /** Is this point on the building? Set for a tap on the map (building-at.ts). */
  covers?(point: { lat: number; lon: number }): boolean;
}

/** The building with this id from its tile pieces; null when none of them has a shape. */
export function tappedBuilding(id: number, pieces: readonly QueriedFeature[]): TappedBuilding | null {
  let minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
  let subqueues: Subqueue[] = [];
  for (const piece of pieces) {
    if (Number(piece.id) !== id) continue;
    const box = boxOf(piece.geometry.coordinates);
    if (!box) continue;
    minLon = Math.min(minLon, box.minLon);
    minLat = Math.min(minLat, box.minLat);
    maxLon = Math.max(maxLon, box.maxLon);
    maxLat = Math.max(maxLat, box.maxLat);
    if (!subqueues.length) subqueues = parseQ(piece.properties?.q);
  }
  if (minLon === Infinity) return null;
  return { id, subqueues, lat: (minLat + maxLat) / 2, lon: (minLon + maxLon) / 2 };
}

/** A report on a building covers all of its subqueues. */
export function buildingTarget(building: TappedBuilding): ReportTarget {
  const { id, lat, lon, subqueues } = building;
  return { type: "building", buildingId: id, lat, lon, subqueues: [...subqueues] };
}
