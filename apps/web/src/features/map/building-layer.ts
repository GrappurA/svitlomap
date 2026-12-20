// Buildings sources and layers. Two city files (src/city-data/): buildings with a subqueue
// first, then the grey ones with none, which only reports can colour.
// Schedule and time changes only replace two paint expressions. Report overrides are feature
// state plus a small stripes layer (override-layer.ts); with none, nothing else changes.
import type { Map as MapLibre } from "maplibre-gl";
import { STATUS_COLORS } from "../../app/status-style.ts";
import {
  type SubqueueStatuses, colorExpression, patternExpression, stripeImages,
} from "./building-paint.ts";
import { FADE_START, fadeIn } from "./map-zoom.ts";
import { EMPTY, feedSource } from "./city-source.ts";
import {
  overrideStripeFilter, overrideStripePattern, scheduleStripeOpacity, withOverrideColor,
} from "./override-paint.ts";
import { stripePixels } from "./stripe-image.ts";

export const BUILDINGS_SOURCE = "buildings";
export const BUILDINGS_FILL = "buildings-fill";
export const UNLISTED_SOURCE = "buildings-unlisted";
export const UNLISTED_FILL = "buildings-unlisted-fill";
const STRIPES = "buildings-stripes";
export const OVERRIDE_STRIPES = "buildings-stripes-reported";
const OPACITY = 0.6;

export function addBuildingLayers(
  map: MapLibre, statuses: SubqueueStatuses, beforeId?: string,
): void {
  for (const { name, statuses: bands } of stripeImages()) {
    if (map.hasImage(name)) continue;
    map.addImage(name, stripePixels(bands.map((s) => STATUS_COLORS[s])), { pixelRatio: 2 });
  }
  map.addSource(BUILDINGS_SOURCE, {
    type: "geojson",
    data: EMPTY(), // the file follows, below
    // One source for every city, set once: the register credit says whose addresses it is.
    attribution: "© OpenStreetMap contributors; адреси Львова: Львівська міська рада (CC BY)",
    maxzoom: 16,
    tolerance: 0.5,
  });
  map.addSource(UNLISTED_SOURCE, {
    type: "geojson", data: EMPTY(), maxzoom: 16, tolerance: 0.5,
  });
  feedSource(map, BUILDINGS_SOURCE, "buildings", true);
  feedSource(map, UNLISTED_SOURCE, "unlisted", true);
  // Fade in over the zones between FADE_START and FADE_END.
  map.addLayer({
    id: UNLISTED_FILL, type: "fill", source: UNLISTED_SOURCE, minzoom: FADE_START,
    paint: {
      "fill-color": withOverrideColor(["to-color", STATUS_COLORS.grey]),
      "fill-opacity": fadeIn(OPACITY),
    },
  }, beforeId);
  map.addLayer({
    id: BUILDINGS_FILL, type: "fill", source: BUILDINGS_SOURCE, minzoom: FADE_START,
    paint: {
      "fill-color": withOverrideColor(colorExpression(statuses)),
      "fill-opacity": fadeIn(OPACITY),
    },
  }, beforeId);
  map.addLayer({
    id: STRIPES, type: "fill", source: BUILDINGS_SOURCE, minzoom: FADE_START,
    // Only buildings with several subqueues can be striped: q then holds a comma.
    filter: ["in", ",", ["to-string", ["get", "q"]]],
    paint: {
      "fill-pattern": patternExpression(statuses),
      "fill-opacity": scheduleStripeOpacity(OPACITY),
    },
  }, beforeId);
  // Buildings striped by reports; hidden until there are some.
  const none = new Map<number, number[]>();
  map.addLayer({
    id: OVERRIDE_STRIPES, type: "fill", source: BUILDINGS_SOURCE, minzoom: FADE_START,
    filter: overrideStripeFilter(none),
    layout: { visibility: "none" },
    paint: { "fill-pattern": overrideStripePattern(none), "fill-opacity": fadeIn(OPACITY) },
  }, beforeId);
}

export function updateBuildingPaint(map: MapLibre, statuses: SubqueueStatuses): void {
  if (!map.getLayer(BUILDINGS_FILL)) return;
  map.setPaintProperty(BUILDINGS_FILL, "fill-color", withOverrideColor(colorExpression(statuses)));
  map.setPaintProperty(STRIPES, "fill-pattern", patternExpression(statuses));
}
