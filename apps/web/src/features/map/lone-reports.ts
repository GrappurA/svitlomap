// Pure: lone (unconfirmed) power reports, shown as small rings on the map.
// A spot is one reported position (a building, or the house a saved line report went to).
// It gets a ring when the reports around it neither confirm nor dispute anything; the ring
// shows the spot's own newest report.
import type { FeatureCollection, Point as GeoPoint } from "geojson";
import {
  type PowerReport, type ReportFeed, type ReportValue, type ScheduleGroups, type Verdict,
  areaVerdict, unknownVerdict,
} from "@svitlomap/shared";

export interface LoneReport { key: string; lat: number; lon: number; value: ReportValue; at: number }

const spotKey = (r: PowerReport) =>
  r.subqueue === null ? `b${r.buildingId}` : `${r.lat.toFixed(6)},${r.lon.toFixed(6)}`;

function verdicts(
  spot: readonly PowerReport[], all: readonly PowerReport[], groups: ScheduleGroups | null,
  now: Date,
): { area: Verdict[]; own: Verdict[] } {
  const first = spot[0]!;
  if (first.subqueue === null) {
    const id = first.buildingId ?? -1;
    return { area: [unknownVerdict(all, id, now)], own: [unknownVerdict(spot, id, now)] };
  }
  const subqueues = [...new Set(spot.map((r) => r.subqueue!))];
  const outages = (s: (typeof subqueues)[number]) => groups?.[s] ?? null;
  return {
    area: subqueues.map((s) => areaVerdict(all, first, s, outages(s), now)),
    own: subqueues.map((s) => areaVerdict(spot, first, s, outages(s), now)),
  };
}

export function loneReports(
  feed: ReportFeed, groups: ScheduleGroups | null, now: Date,
): LoneReport[] {
  const spots = new Map<string, PowerReport[]>();
  for (const report of feed.power) {
    const key = spotKey(report);
    const list = spots.get(key);
    if (list) list.push(report);
    else spots.set(key, [report]);
  }
  const found: LoneReport[] = [];
  for (const [key, spot] of spots) {
    const { area, own } = verdicts(spot, feed.power, groups, now);
    if (area.some((v) => v.kind === "confirmed" || v.kind === "disputed")) continue;
    let newest: { value: ReportValue; at: number } | null = null;
    for (const verdict of own) {
      if (verdict.kind !== "unconfirmed") continue;
      if (!newest || verdict.newestAt > newest.at) {
        newest = { value: verdict.value, at: verdict.newestAt };
      }
    }
    if (newest) found.push({ key, lat: spot[0]!.lat, lon: spot[0]!.lon, ...newest });
  }
  return found.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

export interface LoneProps { v: ReportValue }

export function loneFeatures(lone: readonly LoneReport[]): FeatureCollection<GeoPoint, LoneProps> {
  return {
    type: "FeatureCollection",
    features: lone.map(({ lat, lon, value }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lon, lat] },
      properties: { v: value },
    })),
  };
}

/** Changes only when the rings change, so the source is not reset every tick. */
export function loneKey(lone: readonly LoneReport[]): string {
  return lone.map((r) => `${r.key}:${r.value}`).join("|");
}
