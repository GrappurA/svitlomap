// Pure rules that turn reports into a verdict.
import { distanceM, type Point } from "./geo.ts";
import { crowdsOfPlace, reportsOfSubqueue, socketsOfPlace } from "./report-index.ts";
import { REPORT_RULES } from "./report-settings.ts";
import type { CrowdReport, PowerReport, ReportValue, SocketReport } from "./report-types.ts";
import { kyivMinutes } from "./status.ts";
import type { Outage, Subqueue } from "./types.ts";

export type Verdict =
  | { kind: "none" }
  | { kind: "confirmed"; value: ReportValue; newestAt: number; until: number }
  | { kind: "unconfirmed"; value: ReportValue; newestAt: number }
  | { kind: "disputed"; newestAt: number };

const NONE: Verdict = { kind: "none" };

function minutes(time: string): number {
  const [hours, mins] = time.split(":").map(Number) as [number, number];
  return hours * 60 + mins;
}

/**
 * The scheduled switches around now, as epoch ms. Only today's outages are known, so a switch
 * at midnight that only yesterday's schedule shows is missed.
 */
export function switchTimes(
  outages: readonly Outage[] | null, now: Date,
): { last: number | null; next: number | null } {
  const joined: [number, number][] = [];
  const sorted = (outages ?? []).map((o): [number, number] => [minutes(o.from), minutes(o.to)])
    .sort((a, b) => a[0] - b[0]);
  for (const [from, to] of sorted) {
    const previous = joined.at(-1);
    if (previous && from <= previous[1]) previous[1] = Math.max(previous[1], to);
    else joined.push([from, to]);
  }
  const at = kyivMinutes(now);
  const minuteStart = now.getTime() - (now.getTime() % 60_000);
  const times = joined.flat();
  const toMs = (time: number | undefined) =>
    time === undefined ? null : minuteStart + (time - at) * 60_000;
  return {
    last: toMs(times.filter((time) => time <= at).at(-1)),
    next: toMs(times.find((time) => time > at)),
  };
}

interface Vote { device: number; value: ReportValue; at: number }

/**
 * Of `quorum` times that fit within the window, the oldest; the latest such one, since it ages
 * out last. null when no `quorum` of them fit. Times are newest first.
 */
function together(times: readonly number[], quorum: number): number | null {
  for (let i = quorum - 1; i < times.length; i++) {
    if (times[i - quorum + 1]! - times[i]! <= REPORT_RULES.pairWindowMs) return times[i]!;
  }
  return null;
}

function decide(
  reports: readonly PowerReport[], outages: readonly Outage[] | null, quorum: number, now: Date,
): Verdict {
  const { last, next } = switchTimes(outages, now);
  const oldest = Math.max(now.getTime() - REPORT_RULES.maxAgeMs, last ?? 0);
  const newest = new Map<number, Vote>(); // one vote per device
  for (const { device, value, at } of reports) {
    const time = Date.parse(at);
    if (!(time >= oldest)) continue;
    const held = newest.get(device);
    if (!held || time > held.at) newest.set(device, { device, value, at: time });
  }
  const votes = [...newest.values()].sort((a, b) => b.at - a.at);
  if (!votes.length) return NONE;

  const times = (value: ReportValue) => votes.filter((v) => v.value === value).map((v) => v.at);
  const on = times("on");
  const off = times("off");
  if (on.length === off.length && on.length >= quorum) {
    return { kind: "disputed", newestAt: votes[0]!.at };
  }
  const [value, winning]: [ReportValue, number[]] = on.length > off.length
    ? ["on", on] : ["off", off];
  const oldestNeeded = on.length === off.length ? null : together(winning, quorum);
  if (oldestNeeded !== null) {
    // It ends when fewer than the quorum are still young enough, or at the next switch.
    const until = Math.min(oldestNeeded + REPORT_RULES.maxAgeMs, next ?? Infinity);
    return { kind: "confirmed", value, newestAt: winning[0]!, until };
  }
  return { kind: "unconfirmed", value: votes[0]!.value, newestAt: votes[0]!.at };
}

/** Verdict for a point of one subqueue, from that subqueue's reports within reach. */
export function areaVerdict(
  reports: readonly PowerReport[], point: Point, subqueue: Subqueue,
  outages: readonly Outage[] | null, now: Date,
): Verdict {
  const near = reportsOfSubqueue(reports, subqueue)
    .filter((report) => distanceM(report, point) <= REPORT_RULES.radiusM);
  if (!near.length) return NONE;
  return decide(near, outages, REPORT_RULES.quorum, now);
}

/** Verdict for a building with no subqueue: only its own reports, and more of them. */
export function unknownVerdict(
  reports: readonly PowerReport[], buildingId: number, now: Date,
): Verdict {
  const own = reports.filter((r) => r.subqueue === null && r.buildingId === buildingId);
  return decide(own, null, REPORT_RULES.unknownQuorum, now);
}

/** The newest of one place's reports, while it lasts. */
function newestOf(
  reports: readonly SocketReport[], maxAgeMs: number, now: Date,
): { value: ReportValue; at: number } | null {
  const oldest = now.getTime() - maxAgeMs;
  let found: { value: ReportValue; at: number } | null = null;
  for (const report of reports) {
    const at = Date.parse(report.at);
    if (!(at >= oldest)) continue;
    if (!found || at > found.at) found = { value: report.value, at };
  }
  return found;
}

/** The newest socket report of a place, while it lasts. */
export function socketState(
  sockets: readonly SocketReport[], placeId: string, now: Date,
): { value: ReportValue; at: number } | null {
  return newestOf(socketsOfPlace(sockets, placeId), REPORT_RULES.socketMaxAgeMs, now);
}

/** The newest free-seats report of a place, while it lasts. One is enough; "off" means full. */
export function crowdState(
  crowds: readonly CrowdReport[], placeId: string, now: Date,
): { value: ReportValue; at: number } | null {
  return newestOf(crowdsOfPlace(crowds, placeId), REPORT_RULES.crowdMaxAgeMs, now);
}
