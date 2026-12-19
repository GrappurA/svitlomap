// Block zones source and layers, shown when zoomed out. Schedule and time changes only replace
// paint expressions and filters. The file is a city file, replaced only by a newer one.
import type { Map as MapLibre } from "maplibre-gl";
import type { SubqueueStatuses } from "./building-paint.ts";
import { EMPTY, feedSource } from "./city-source.ts";
import { FADE_END, fadeOut } from "./map-zoom.ts";
import {
  BORDER_OFFSET, BORDER_WIDTH, type Side, ZONE_FILL_FILTER, borderColor, borderFilter, zoneFillColor,
} from "./zone-paint.ts";

const SOURCE = "zones";
const FILL = "zones-fill";
const BORDER: Record<Side, string> = { a: "zones-border-a", b: "zones-border-b" };
const SIDES: Side[] = ["a", "b"];
const FILL_OPACITY = 0.4;

export function addZoneLayers(
  map: MapLibre, statuses: SubqueueStatuses, beforeId?: string,
): void {
  map.addSource(SOURCE, {
    type: "geojson", data: EMPTY(), tolerance: 0.5,
    attribution: "© OpenStreetMap contributors",
  });
  feedSource(map, SOURCE, "zones");
  map.addLayer({
    id: FILL, type: "fill", source: SOURCE, maxzoom: FADE_END,
    filter: ZONE_FILL_FILTER,
    paint: { "fill-color": zoneFillColor(statuses), "fill-opacity": fadeOut(FILL_OPACITY) },
  }, beforeId);
  for (const side of SIDES) {
    map.addLayer({
      id: BORDER[side], type: "line", source: SOURCE, maxzoom: FADE_END,
      filter: borderFilter(side, statuses),
      layout: { "line-join": "round", "line-cap": "butt" },
      paint: {
        "line-color": borderColor(side, statuses),
        "line-width": BORDER_WIDTH,
        "line-offset": BORDER_OFFSET[side],
        "line-opacity": fadeOut(1),
      },
    }, beforeId);
  }
}

export function updateZonePaint(map: MapLibre, statuses: SubqueueStatuses): void {
  if (!map.getLayer(FILL)) return;
  map.setPaintProperty(FILL, "fill-color", zoneFillColor(statuses));
  for (const side of SIDES) {
    map.setPaintProperty(BORDER[side], "line-color", borderColor(side, statuses));
    map.setFilter(BORDER[side], borderFilter(side, statuses));
  }
}
