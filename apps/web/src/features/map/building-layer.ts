// Buildings source and layers. The 15 MB file is loaded once by MapLibre's worker;
// schedule and time changes only replace two paint expressions.
import type { Map as MapLibre } from "maplibre-gl";
import { STATUS_COLORS } from "../../app/status-style.ts";
import {
  type SubqueueStatuses, colorExpression, patternExpression, stripeImages,
} from "./building-paint.ts";
import { FADE_START, fadeIn } from "./map-zoom.ts";
import { stripePixels } from "./stripe-image.ts";

const SOURCE = "buildings";
const FILL = "buildings-fill";
const STRIPES = "buildings-stripes";
const OPACITY = 0.6;

export function addBuildingLayers(
  map: MapLibre, url: string, statuses: SubqueueStatuses, beforeId?: string,
): void {
  for (const { name, statuses: bands } of stripeImages()) {
    if (map.hasImage(name)) continue;
    map.addImage(name, stripePixels(bands.map((s) => STATUS_COLORS[s])), { pixelRatio: 2 });
  }
  map.addSource(SOURCE, {
    type: "geojson",
    data: url,
    attribution: "© OpenStreetMap contributors",
    maxzoom: 16,
    tolerance: 0.5,
  });
  // Fade in over the zones between FADE_START and FADE_END.
  map.addLayer({
    id: FILL, type: "fill", source: SOURCE, minzoom: FADE_START,
    paint: { "fill-color": colorExpression(statuses), "fill-opacity": fadeIn(OPACITY) },
  }, beforeId);
  map.addLayer({
    id: STRIPES, type: "fill", source: SOURCE, minzoom: FADE_START,
    // Only buildings with several subqueues can be striped: q then holds a comma.
    filter: ["in", ",", ["to-string", ["get", "q"]]],
    paint: { "fill-pattern": patternExpression(statuses), "fill-opacity": fadeIn(OPACITY) },
  }, beforeId);
}

export function updateBuildingPaint(map: MapLibre, statuses: SubqueueStatuses): void {
  if (!map.getLayer(FILL)) return;
  map.setPaintProperty(FILL, "fill-color", colorExpression(statuses));
  map.setPaintProperty(STRIPES, "fill-pattern", patternExpression(statuses));
}
