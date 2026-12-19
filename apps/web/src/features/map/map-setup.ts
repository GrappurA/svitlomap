// Creating the map: worker URL, background style with an offline fallback, attribution.
import { Map as MapLibre, type StyleSpecification, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { cityById, DEFAULT_CITY } from "@svitlomap/shared";
import { getCity } from "../../city-data/current-city.ts";
import { addCredits } from "./credits-control.ts";
import { firstVisitCache } from "./first-visit-cache.ts";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const STYLE_TIMEOUT_MS = 8000;

/** Plain background so buildings and places still show when the basemap cannot load. */
const FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#eef0f2" } }],
};

// Vite does not see MapLibre's own worker lookup, so the worker file is shipped as an asset.
setWorkerUrl(new URL(workerUrl, window.location.href).href);

/** The background style, or the plain fallback when offline or the request fails. */
export async function loadBaseStyle(): Promise<StyleSpecification> {
  const abort = new AbortController(); // AbortSignal.timeout is missing before iOS 16
  const timer = setTimeout(() => abort.abort(), STYLE_TIMEOUT_MS);
  try {
    const response = await fetch(STYLE_URL, { signal: abort.signal });
    if (!response.ok) throw new Error(`style: ${response.status}`);
    return (await response.json()) as StyleSpecification;
  } catch {
    return FALLBACK_STYLE;
  } finally {
    clearTimeout(timer);
  }
}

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

/**
 * Where our buildings go: right above the basemap's own buildings, whose 3D version is hidden
 * (with the map flat it would paint over our colours). Undefined: on top (fallback style).
 */
export function buildingsBeforeId(map: MapLibre): string | undefined {
  const layers = map.getStyle().layers;
  for (const layer of layers) {
    if (layer.type === "fill-extrusion") map.setLayoutProperty(layer.id, "visibility", "none");
  }
  let last = -1;
  layers.forEach((layer, index) => {
    if (layer.id.startsWith("building")) last = index;
  });
  if (last >= 0) return layers[last + 1]?.id;
  return layers.find((layer) => layer.type === "symbol")?.id;
}
