// React wrapper: building colours follow confirmed power reports while the map is mounted.
import type { Map as MapLibre } from "maplibre-gl";
import type { ReportFeed, ScheduleGroups } from "@svitlomap/shared";
import { useEffect, useRef } from "react";
import { type ReportOverrides, createReportOverrides } from "./report-overrides.ts";

/**
 * Recolours buildings near confirmed reports. Pass the same feed object until it changes:
 * every new feed, schedule or `now` recomputes (cheap when no report can confirm).
 */
export function useReportOverrides(
  map: MapLibre | null, feed: ReportFeed, groups: ScheduleGroups | null, now: Date,
): void {
  const controller = useRef<ReportOverrides | null>(null);
  useEffect(() => {
    if (!map) return;
    const created = createReportOverrides(map);
    controller.current = created;
    return () => {
      created.dispose();
      controller.current = null;
    };
  }, [map]);
  useEffect(() => {
    controller.current?.update(feed, groups, now);
  }, [map, feed, groups, now]);
}
