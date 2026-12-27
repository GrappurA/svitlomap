// Keeps building colours in step with confirmed power reports.
//
// Buildings live only in MapLibre's worker, so the ones near reports are read back from loaded
// tiles: on each update, and (debounced) when tiles load or the map stops moving, since tiles
// MapLibre kept from earlier come back without a load event. Buildings are kept by id, so one
// that scrolls out of view keeps its override. A timer recomputes when the first override may
// end. With no report that could confirm, all of this is skipped.
import type { MapSourceDataEvent, Map as MapLibre } from "maplibre-gl";
import type { ReportFeed, ScheduleGroups } from "@svitlomap/shared";
import { BUILDINGS_SOURCE } from "./building-layer.ts";
import { subqueueStatuses } from "./building-paint.ts";
import { applyOverrides, queryBuildings } from "./override-layer.ts";
import { activeReports, computeOverrides, isIdle, unknownIds } from "./override-rules.ts";
import { type SampleCache, addPieces, samples } from "./override-samples.ts";

const SETTLE_MS = 250;        // wait for a burst of tile loads to end
const MIN_TIMER_MS = 1000;
const MAX_TIMER_MS = 2 ** 31 - 1;
const MAX_CACHED = 50_000;    // buildings kept by id before the cache starts over

export interface ReportOverrides {
  update(feed: ReportFeed, groups: ScheduleGroups | null, now: Date): void;
  dispose(): void;
}

export function createReportOverrides(map: MapLibre): ReportOverrides {
  let feed: ReportFeed = { power: [], sockets: [], crowds: [], places: [] };
  let groups: ScheduleGroups | null = null;
  let givenNow = new Date(0);
  let shown = new Map<number, number>();
  let shownStripes = "[]";
  let idle = true;
  const cache: SampleCache = new Map();
  let settle: ReturnType<typeof setTimeout> | undefined;
  let expiry: ReturnType<typeof setTimeout> | undefined;

  // The caller's clock, moved on by real time for timer and map-event recomputes.
  const current = () => new Date(Math.max(givenNow.getTime(), Date.now()));

  function recompute(now: Date): void {
    clearTimeout(expiry);
    const active = activeReports(feed, now);
    idle = isIdle(active);
    if (idle) {
      cache.clear();
      if (shown.size) show(new Map());
      return;
    }
    if (cache.size > MAX_CACHED) cache.clear();
    addPieces(cache, queryBuildings(map, [...active.bySubqueue.keys()], unknownIds(active)));
    const statuses = subqueueStatuses(groups, now);
    const { masks, nextChange } = computeOverrides(samples(cache), active, statuses, groups, now);
    show(masks);
    if (nextChange !== null) {
      const wait = Math.min(Math.max(nextChange - Date.now(), MIN_TIMER_MS), MAX_TIMER_MS);
      expiry = setTimeout(() => recompute(current()), wait);
    }
  }

  function show(masks: Map<number, number>): void {
    shownStripes = applyOverrides(map, shown, masks, shownStripes);
    shown = masks;
  }

  function soon(): void {
    if (idle) return;
    clearTimeout(settle);
    settle = setTimeout(() => recompute(current()), SETTLE_MS);
  }
  const onData = (event: MapSourceDataEvent) => {
    if (event.sourceId === BUILDINGS_SOURCE && event.tile) soon();
  };
  map.on("sourcedata", onData);
  map.on("moveend", soon);

  return {
    update(nextFeed, nextGroups, now) {
      feed = nextFeed;
      groups = nextGroups;
      givenNow = now;
      recompute(now);
    },
    dispose() {
      clearTimeout(settle);
      clearTimeout(expiry);
      map.off("sourcedata", onData);
      map.off("moveend", soon);
      try {
        if (shown.size) show(new Map());
      } catch {
        // The map was already removed: its state went with it.
      }
    },
  };
}
