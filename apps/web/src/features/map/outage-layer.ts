// Houses the power company lists as off now: red dots over the buildings, whatever the schedule's
// colour. Under the places. Shown from far out too, so they are seen when the app opens (zoom 13).
// A tap goes to the building.
import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { FADE_START } from "./map-zoom.ts";
import { PLACES_LAYER } from "./place-layer.ts";

const SOURCE = "company-outages";
const FROM_ZOOM = 11;
export const OUTAGE_LAYER = "company-outages-dots";

export function addOutageLayer(map: MapLibre): void {
  map.addSource(SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({
    id: OUTAGE_LAYER, type: "circle", source: SOURCE, minzoom: FROM_ZOOM,
    paint: {
      "circle-color": STATUS_COLORS.red,
      "circle-radius": ["interpolate", ["linear"], ["zoom"], FROM_ZOOM, 2, FADE_START, 4, 17, 7],
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], FROM_ZOOM, 0.5, FADE_START, 1, 17, 2],
    },
  }, map.getLayer(PLACES_LAYER) ? PLACES_LAYER : undefined);
}

export function setOutageData(map: MapLibre, points: readonly [number, number][]): void {
  map.getSource<GeoJSONSource>(SOURCE)?.setData({
    type: "FeatureCollection",
    features: points.map(([lat, lon]) => ({
      type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [lon, lat] },
    })),
  });
}
