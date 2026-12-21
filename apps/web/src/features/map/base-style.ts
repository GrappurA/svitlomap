// The background style: OpenFreeMap's, changed for us before the map is made, so no tile is
// processed twice. A plain background when it cannot be loaded.
import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { withUkrainianLabels } from "./basemap-labels.ts";

export const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty"; // also in index.html
const STYLE_TIMEOUT_MS = 8000;

/** Plain background so buildings and places still show when the basemap cannot load. */
export const FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#eef0f2" } }],
};

/** Pure: Ukrainian labels, no 3D buildings (with the map flat they would paint over our colours). */
export function prepareStyle(style: StyleSpecification): StyleSpecification {
  const layers = withUkrainianLabels(style.layers).map((layer): LayerSpecification =>
    layer.type === "fill-extrusion"
      ? { ...layer, layout: { ...layer.layout, visibility: "none" } } : layer);
  return { ...style, layers };
}

/**
 * Pure: the layer ours go under, right above the basemap's own buildings. Undefined: on top
 * (fallback style).
 */
export function buildingsBeforeId(layers: readonly LayerSpecification[]): string | undefined {
  const last = layers.map((layer) => layer.id.startsWith("building")).lastIndexOf(true);
  if (last >= 0) return layers[last + 1]?.id;
  return layers.find((layer) => layer.type === "symbol")?.id;
}

/** The background style, or the plain fallback when offline or the request fails. */
export async function loadBaseStyle(): Promise<StyleSpecification> {
  const abort = new AbortController(); // AbortSignal.timeout is missing before iOS 16
  const timer = setTimeout(() => abort.abort(), STYLE_TIMEOUT_MS);
  try {
    const response = await fetch(STYLE_URL, { signal: abort.signal });
    if (!response.ok) throw new Error(`style: ${response.status}`);
    return prepareStyle((await response.json()) as StyleSpecification);
  } catch {
    return FALLBACK_STYLE;
  } finally {
    clearTimeout(timer);
  }
}
