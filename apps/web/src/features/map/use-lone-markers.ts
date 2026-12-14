// Keeps the lone-report rings in step with the feed, the schedule and the clock.
import type { ReportFeed, ScheduleGroups } from "@svitlomap/shared";
import type { Map as MapLibre } from "maplibre-gl";
import { useEffect, useRef } from "react";
import { setLoneData } from "./lone-layer.ts";
import { loneFeatures, loneKey, loneReports } from "./lone-reports.ts";

export function useLoneMarkers(
  map: MapLibre | null, feed: ReportFeed, groups: ScheduleGroups | null, now: Date,
): void {
  const lone = loneReports(feed, groups, now);
  const key = loneKey(lone);
  const latest = useRef(lone);
  latest.current = lone;
  useEffect(() => {
    if (map) setLoneData(map, loneFeatures(latest.current));
  }, [map, key]);
}
