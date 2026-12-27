// Pure status of a searched address: the schedule, with confirmed reports near its point.
import {
  placeReportState, placeState, type Point, type ReportedPlace, type ReportFeed,
  type ScheduleGroups, type Subqueue,
} from "@svitlomap/shared";

/** Without a point no report can be matched, so the schedule alone decides. */
export function addressState(
  point: Point | null, subqueues: readonly Subqueue[], groups: ScheduleGroups | null,
  feed: ReportFeed, now: Date,
): ReportedPlace {
  if (!point) return { ...placeState(subqueues, false, groups, now), socket: null, verdicts: [], seats: null };
  // An address is not a place: with no id, no socket report can belong to it.
  const address = { ...point, id: "", subqueues, generator: false };
  return placeReportState(address, groups, feed, now);
}
