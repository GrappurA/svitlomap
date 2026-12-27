// Status of a building or place with reports laid over the schedule.
import type { Point } from "./geo.ts";
import { areaVerdict, crowdState, socketState, unknownVerdict, type Verdict } from "./report-rules.ts";
import type { ReportFeed, ReportValue } from "./report-types.ts";
import type { ScheduleGroups } from "./schedule-parse.ts";
import { outageState, type PowerState, worstState } from "./status.ts";
import type { Subqueue } from "./types.ts";

export interface ReportedState extends PowerState {
  verdict: Verdict;  // confirmed: the status comes from reports, not the schedule
}

const fromValue = (value: ReportValue): PowerState =>
  ({ status: value === "on" ? "green" : "red", until: null });

/** One subqueue at a point. */
export function reportedState(
  point: Point, subqueue: Subqueue, groups: ScheduleGroups | null, feed: ReportFeed, now: Date,
): ReportedState {
  const outages = groups?.[subqueue] ?? null;
  const verdict = areaVerdict(feed.power, point, subqueue, outages, now);
  const state = verdict.kind === "confirmed" ? fromValue(verdict.value) : outageState(outages, now);
  return { ...state, verdict };
}

/** A building with no subqueue: grey until enough people report it. */
export function unknownState(buildingId: number, feed: ReportFeed, now: Date): ReportedState {
  const verdict = unknownVerdict(feed.power, buildingId, now);
  const state: PowerState = verdict.kind === "confirmed"
    ? fromValue(verdict.value) : { status: "grey", until: null };
  return { ...state, verdict };
}

export interface ReportedPlace extends PowerState {
  socket: { value: ReportValue; at: number } | null;  // outranks everything else
  verdicts: Verdict[];                                // one per subqueue, "none" left out
  full: { at: number } | null;                        // no free seats; the colour ignores it
}

export function placeReportState(
  place: Point & { id: string; subqueues: readonly Subqueue[]; generator: boolean },
  groups: ScheduleGroups | null, feed: ReportFeed, now: Date,
): ReportedPlace {
  const states = place.subqueues.map((s) => reportedState(place, s, groups, feed, now));
  const socket = socketState(feed.sockets, place.id, now);
  const state: PowerState = socket ? fromValue(socket.value)
    : place.generator ? { status: "green", until: null }
    : worstState(states);
  const verdicts = states.map((s) => s.verdict).filter((v) => v.kind !== "none");
  const crowd = crowdState(feed.crowds, place.id, now);
  const full = crowd?.value === "off" ? { at: crowd.at } : null;
  return { status: state.status, until: state.until, socket, verdicts, full };
}
