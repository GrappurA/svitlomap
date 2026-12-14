// Lone (unconfirmed) reports as small hollow rings in the report's colour, under the places.
// Like places, they appear where the buildings start to fade in. A tap goes to the building.
import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl";
import type { FeatureCollection, Point as GeoPoint } from "geojson";
import { STATUS_COLORS } from "../../app/status-style.ts";
import type { LoneProps } from "./lone-reports.ts";
import { FADE_START } from "./map-zoom.ts";
import { PLACES_LAYER } from "./place-layer.ts";

const SOURCE = "lone-reports";
export const LONE_LAYER = "lone-reports-rings";

export function addLoneLayer(map: MapLibre): void {
  map.addSource(SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({
    id: LONE_LAYER, type: "circle", source: SOURCE, minzoom: FADE_START,
    paint: {
      "circle-color": "#ffffff",
      "circle-radius": ["interpolate", ["linear"], ["zoom"], FADE_START, 3, 17, 6],
      "circle-stroke-color": ["match", ["get", "v"], "on", STATUS_COLORS.green, STATUS_COLORS.red],
      "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], FADE_START, 2, 17, 3],
    },
  }, map.getLayer(PLACES_LAYER) ? PLACES_LAYER : undefined);
}

export function setLoneData(map: MapLibre, collection: FeatureCollection<GeoPoint, LoneProps>): void {
  map.getSource<GeoJSONSource>(SOURCE)?.setData(collection);
}
