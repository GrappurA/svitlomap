// Pure: what the building popup says, one row per subqueue (one row for a grey building).
import {
  type ReportFeed, type ReportedState, type ScheduleGroups, type Subqueue, reportedState,
  unknownState,
} from "@svitlomap/shared";
import { reportedLabel, verdictNote } from "../../app/report-text.ts";
import type { TappedBuilding } from "./building-target.ts";

export interface StatusRow {
  subqueue: Subqueue | null;
  state: ReportedState;
  label: string;          // «світло є до 18:00», «світла немає», «невідомо»
  note: string | null;    // where it comes from when reports play a part
}

export function buildingRows(
  building: TappedBuilding, groups: ScheduleGroups | null, feed: ReportFeed, now: Date,
): StatusRow[] {
  const states: [Subqueue | null, ReportedState][] = building.subqueues.length
    ? building.subqueues.map((s) => [s, reportedState(building, s, groups, feed, now)])
    : [[null, unknownState(building.id, feed, now)]];
  return states.map(([subqueue, state]) => ({
    subqueue, state, label: reportedLabel(state, state.verdict), note: verdictNote(state.verdict, now),
  }));
}
