// Buildings sources and layers. Two files, each loaded once by MapLibre's worker: buildings with
// a subqueue first, then the grey ones with none, which only reports can colour.
// Schedule and time changes only replace two paint expressions. Report overrides are feature
// state plus a small stripes layer (override-layer.ts); with none, nothing else changes.
import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl";
import { STATUS_COLORS } from "../../app/status-style.ts";
import {
  type SubqueueStatuses, colorExpression, patternExpression, stripeImages,
} from "./building-paint.ts";
import { FADE_START, fadeIn } from "./map-zoom.ts";
import { precachedUrl } from "./precached-url.ts";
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

async function loadInto(map: MapLibre, source: string, url: string): Promise<void> {
  const data = await precachedUrl(url);
  // The map may have been removed meanwhile; then it has no sources to fill.
  if (map.style) await map.getSource<GeoJSONSource>(source)?.setData(data);
}

/** The grey ones go second, and still load when the coloured ones fail. */
async function loadBuildings(map: MapLibre, urls: BuildingUrls): Promise<void> {
  const failed = (cause: unknown) => console.warn("buildings", cause);
  await loadInto(map, BUILDINGS_SOURCE, urls.listed).catch(failed);
  await loadInto(map, UNLISTED_SOURCE, urls.unlisted).catch(failed);
}

export interface BuildingUrls { listed: string; unlisted: string }

export function addBuildingLayers(
  map: MapLibre, urls: BuildingUrls, statuses: SubqueueStatuses, beforeId?: string,
): void {
  for (const { name, statuses: bands } of stripeImages()) {
    if (map.hasImage(name)) continue;
    map.addImage(name, stripePixels(bands.map((s) => STATUS_COLORS[s])), { pixelRatio: 2 });
  }
  map.addSource(BUILDINGS_SOURCE, {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] }, // the file follows, below
    attribution: "© OpenStreetMap contributors; адреси: Львівська міська рада (CC BY)",
    maxzoom: 16,
    tolerance: 0.5,
  });
  map.addSource(UNLISTED_SOURCE, {
    type: "geojson", data: { type: "FeatureCollection", features: [] }, maxzoom: 16, tolerance: 0.5,
  });
  void loadBuildings(map, urls);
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
