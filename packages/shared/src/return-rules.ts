// Pure rule for a return worth an alert: people confirm power where it was known to be off.
import { distanceM, type Point } from "./geo.ts";
import { areaVerdict } from "./report-rules.ts";
import { REPORT_RULES } from "./report-settings.ts";
import type { PowerReport } from "./report-types.ts";
import { kyivMinutes } from "./status.ts";
import type { Outage, Subqueue } from "./types.ts";

export const RETURN_RULES = {
  recentOutageMs: 60 * 60 * 1000,    // a scheduled outage counts this long after it ends
  offMemoryMs: 2 * 60 * 60 * 1000,   // and confirmed «немає» reports this long
} as const;

export interface Return {
  at: number;      // the newest confirming report, epoch ms
  offAt: number;   // the latest moment the power was known to be off; a later one is a new outage
}

function minutes(time: string): number {
  const [hours, mins] = time.split(":").map(Number) as [number, number];
  return hours * 60 + mins;
}

/** Start of today's outage that is going on or ended lately, joined with those touching it. */
function scheduledOff(outages: readonly Outage[] | null, now: Date): number | null {
  const joined: [number, number][] = [];
  const sorted = (outages ?? []).map((o): [number, number] => [minutes(o.from), minutes(o.to)])
    .sort((a, b) => a[0] - b[0]);
  for (const [from, to] of sorted) {
    const previous = joined.at(-1);
    if (previous && from <= previous[1]) previous[1] = Math.max(previous[1], to);
    else joined.push([from, to]);
  }
  const at = kyivMinutes(now);
  const oldestEnd = at - RETURN_RULES.recentOutageMs / 60_000;
  const found = joined.filter(([from, to]) => from <= at && to > oldestEnd).at(-1);
  if (!found) return null;
  return now.getTime() - (now.getTime() % 60_000) - (at - found[0]) * 60_000;
}

/** Newest moment at which enough devices had said «немає» close together. */
function reportedOff(reports: readonly PowerReport[], now: Date): number | null {
  const oldest = now.getTime() - RETURN_RULES.offMemoryMs;
  const off = reports.filter((r) => r.value === "off" && Date.parse(r.at) >= oldest)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  for (const newest of off) {
    const end = Date.parse(newest.at);
    const devices = new Set(off.filter((r) => {
      const time = Date.parse(r.at);
      return time <= end && end - time <= REPORT_RULES.pairWindowMs;
    }).map((r) => r.device));
    if (devices.size >= REPORT_RULES.quorum) return end;
  }
  return null;
}

/**
 * Null unless reports confirm power at the point now and it was known to be off before that.
 * `reports` must reach back `offMemoryMs`.
 */
export function confirmedReturn(
  reports: readonly PowerReport[], point: Point, subqueue: Subqueue,
  outages: readonly Outage[] | null, now: Date,
): Return | null {
  const verdict = areaVerdict(reports, point, subqueue, outages, now);
  if (verdict.kind !== "confirmed" || verdict.value !== "on") return null;
  const near = reports.filter((r) =>
    r.subqueue === subqueue && distanceM(r, point) <= REPORT_RULES.radiusM);
  const known = [scheduledOff(outages, now), reportedOff(near, now)]
    .filter((time): time is number => time !== null && time <= verdict.newestAt);
  return known.length ? { at: verdict.newestAt, offAt: Math.max(...known) } : null;
}
