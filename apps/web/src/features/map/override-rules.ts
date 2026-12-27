// Pure: which buildings take their colour from confirmed power reports instead of the schedule.
// A building's colour is a mask of its subqueues' statuses (see building-paint.ts); an override
// is that mask recomputed with reports laid over the schedule, kept only where it differs.
import {
  type PowerReport, type ReportFeed, REPORT_RULES, type ScheduleGroups, type Subqueue,
  distanceM, reportedState, unknownState,
} from "@svitlomap/shared";
import { STATUS_BITS, type SubqueueStatuses, buildingMask } from "./building-paint.ts";

/** A loaded building: its id, subqueues and the middle of its bounding box. */
export interface BuildingSample { id: number; q: Subqueue[]; lat: number; lon: number }

/** Power reports that can still count, split by what they can affect. */
export interface ActiveReports {
  bySubqueue: Map<Subqueue, PowerReport[]>; // only subqueues with enough devices to confirm
  unknown: PowerReport[];                   // reports on buildings with no subqueue
  nextAgeOut: number | null;                // when the first of them stops counting
}

export interface Overrides {
  masks: Map<number, number>;  // building id to mask, only where it differs from the schedule
  nextChange: number | null;   // epoch ms when some override may end
}

const devices = (reports: readonly PowerReport[]) => new Set(reports.map((r) => r.device)).size;

/** Cheap first pass: an empty or stale feed gives nothing to do. */
export function activeReports(feed: ReportFeed, now: Date): ActiveReports {
  const oldest = now.getTime() - REPORT_RULES.maxAgeMs;
  const grouped = new Map<Subqueue, PowerReport[]>();
  const unknown: PowerReport[] = [];
  let nextAgeOut: number | null = null;
  for (const report of feed.power) {
    const at = Date.parse(report.at);
    if (!(at >= oldest)) continue;
    const ageOut = at + REPORT_RULES.maxAgeMs;
    if (nextAgeOut === null || ageOut < nextAgeOut) nextAgeOut = ageOut;
    if (report.subqueue === null) {
      unknown.push(report);
      continue;
    }
    const list = grouped.get(report.subqueue);
    if (list) list.push(report);
    else grouped.set(report.subqueue, [report]);
  }
  const bySubqueue = new Map<Subqueue, PowerReport[]>();
  for (const [subqueue, reports] of grouped) {
    if (devices(reports) >= REPORT_RULES.quorum) bySubqueue.set(subqueue, reports);
  }
  const unknownCount = devices(unknown) >= REPORT_RULES.unknownQuorum ? unknown : [];
  return { bySubqueue, unknown: unknownCount, nextAgeOut };
}

export function isIdle(active: ActiveReports): boolean {
  return active.bySubqueue.size === 0 && active.unknown.length === 0;
}

/** Buildings that reports call unknown. */
export function unknownIds(active: ActiveReports): number[] {
  const ids = active.unknown.map((r) => r.buildingId).filter((id) => id !== null);
  return [...new Set(ids)];
}

/** Whether a point lies within reach of any of these reports. */
export function withinReach(point: { lat: number; lon: number }, reports: readonly PowerReport[]): boolean {
  return reports.some((report) => distanceM(report, point) <= REPORT_RULES.radiusM);
}

const earlier = (a: number | null, b: number | null) =>
  a === null ? b : b === null ? a : Math.min(a, b);

/** Override masks for the sampled buildings and for reported buildings with no subqueue. */
export function computeOverrides(
  buildings: Iterable<BuildingSample>, active: ActiveReports,
  statuses: SubqueueStatuses, groups: ScheduleGroups | null, now: Date,
): Overrides {
  const masks = new Map<number, number>();
  let nextChange = active.nextAgeOut;
  if (isIdle(active)) return { masks, nextChange: null };

  const sampled = [...buildings];
  for (const building of sampled) {
    if (!building.q.some((s) => active.bySubqueue.has(s))) continue;
    let mask = 0;
    let changed = false;
    for (const subqueue of building.q) {
      const reports = active.bySubqueue.get(subqueue);
      if (!reports || !withinReach(building, reports)) {
        mask |= STATUS_BITS[statuses[subqueue] ?? "grey"];
        continue;
      }
      const feed: ReportFeed = { power: reports, sockets: [], crowds: [], places: [] };
      const state = reportedState(building, subqueue, groups, feed, now);
      mask |= STATUS_BITS[state.status];
      if (state.verdict.kind === "confirmed") {
        changed = true;
        nextChange = earlier(nextChange, state.verdict.until);
      }
    }
    if (changed && mask !== buildingMask(building.q, statuses)) masks.set(building.id, mask);
  }

  const unknownFeed: ReportFeed = { power: active.unknown, sockets: [], crowds: [], places: [] };
  // A report that calls a building unknown cannot recolour one that has subqueues.
  const known = new Set<number>();
  for (const building of sampled) if (building.q.length) known.add(building.id);
  for (const id of unknownIds(active)) {
    if (known.has(id)) continue;
    const state = unknownState(id, unknownFeed, now);
    if (state.verdict.kind !== "confirmed") continue;
    masks.set(id, STATUS_BITS[state.status]);
    nextChange = earlier(nextChange, state.verdict.until);
  }
  return { masks, nextChange };
}

/** What to set and clear so the map goes from `before` to `after`. */
export function diffOverrides(
  before: ReadonlyMap<number, number>, after: ReadonlyMap<number, number>,
): { set: [number, number][]; clear: number[] } {
  const set: [number, number][] = [];
  const clear: number[] = [];
  for (const [id, mask] of after) if (before.get(id) !== mask) set.push([id, mask]);
  for (const id of before.keys()) if (!after.has(id)) clear.push(id);
  return { set, clear };
}
