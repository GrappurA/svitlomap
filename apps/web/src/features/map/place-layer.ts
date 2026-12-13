// Places as small coloured points; bigger as you zoom in, green ones on top.
// Hidden on the far zone view: they appear where the buildings start to fade in.
import type { GeoJSONSource, Map as MapLibre, PointLike } from "maplibre-gl";
import type { FeatureCollection, Point as GeoPoint } from "geojson";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { FADE_START } from "./map-zoom.ts";
import type { PlaceProps } from "./place-info.ts";

const SOURCE = "places";
export const PLACES_LAYER = "places-circles";
const TAP_SLOP = 12;

export function addPlaceLayer(map: MapLibre): void {
  map.addSource(SOURCE, {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] },
    attribution: "Заклади: OpenStreetMap, Overture Maps",
  });
  map.addLayer({
    id: PLACES_LAYER, type: "circle", source: SOURCE, minzoom: FADE_START,
    layout: { "circle-sort-key": ["get", "k"] },
    paint: {
      "circle-color": ["match", ["get", "s"],
        "green", STATUS_COLORS.green, "yellow", STATUS_COLORS.yellow,
        "red", STATUS_COLORS.red, STATUS_COLORS.grey],
      "circle-radius": ["interpolate", ["linear"], ["zoom"], FADE_START, 4, 17, 9],
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], FADE_START, 1.5, 17, 2],
    },
  });
}

export function setPlaceData(
  map: MapLibre, collection: FeatureCollection<GeoPoint, PlaceProps>,
): void {
  map.getSource<GeoJSONSource>(SOURCE)?.setData(collection);
}

/** Id of the place under a tap, with a little slop for fingers; null for empty map. */
export function placeAt(map: MapLibre, x: number, y: number): string | null {
  // Below minzoom the layer is not drawn, so nothing there may be tapped.
  if (!map.getLayer(PLACES_LAYER) || map.getZoom() < FADE_START) return null;
  const box: [PointLike, PointLike] = [[x - TAP_SLOP, y - TAP_SLOP], [x + TAP_SLOP, y + TAP_SLOP]];
  const hits = map.queryRenderedFeatures(box, { layers: [PLACES_LAYER] });
  let best: { id: string; d: number } | null = null;
  for (const hit of hits) {
    if (hit.geometry.type !== "Point") continue;
    const p = map.project(hit.geometry.coordinates as [number, number]);
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (!best || d < best.d) best = { id: String(hit.properties.id), d };
  }
  return best?.id ?? null;
}
