// Creating the map: worker URL, start view, attribution.
import { Map as MapLibre, type StyleSpecification, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { cityById, DEFAULT_CITY } from "@svitlomap/shared";
import { getCity } from "../../city-data/current-city.ts";
import { STYLE_URL } from "./base-style.ts";
import { addCredits } from "./credits-control.ts";
import { firstVisitCache } from "./first-visit-cache.ts";

// Vite does not see MapLibre's own worker lookup, so the worker file is shipped as an asset.
setWorkerUrl(new URL(workerUrl, window.location.href).href);

/** The map's centre for a city, as MapLibre wants it: [lon, lat]. */
export function cityCenter(id: string): [number, number] {
  const { lon, lat } = (cityById(id) ?? cityById(DEFAULT_CITY)!).center;
  return [lon, lat];
}

export function createMap(container: HTMLElement, style: StyleSpecification): MapLibre {
  const firstVisit = firstVisitCache(STYLE_URL);
  const map = new MapLibre({
    container,
    style,
    transformRequest: firstVisit?.transformRequest,
    center: cityCenter(getCity()),
    zoom: 13,
    minZoom: 9,
    maxZoom: 19,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  if (firstVisit) map.once("remove", firstVisit.attach(map));
  // Credits come from the sources: the basemap TileJSON (OpenFreeMap, OpenMapTiles,
  // OpenStreetMap) and our own buildings and places, so they stay when offline.
  addCredits(map);
  return map;
}
