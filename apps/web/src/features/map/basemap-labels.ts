// Basemap labels in Ukrainian only. The OpenFreeMap style shows latin and local names together;
// every symbol layer whose text uses a name gets Ukrainian (or the local name) instead.
// Road shields and house numbers (ref, housenumber) are left alone.
import type { ExpressionSpecification, LayerSpecification, Map as MapLibre } from "maplibre-gl";

export const UKRAINIAN_NAME: ExpressionSpecification = ["coalesce", ["get", "name:uk"], ["get", "name"]];

/** Ids of symbol layers whose text-field mentions a name property. Pure. */
export function nameLabelLayers(layers: readonly LayerSpecification[]): string[] {
  return layers
    .filter((layer) => layer.type === "symbol")
    .filter((layer) => /\bname/.test(JSON.stringify(layer.layout?.["text-field"] ?? "")))
    .map((layer) => layer.id);
}

export function applyUkrainianLabels(map: MapLibre): void {
  for (const id of nameLabelLayers(map.getStyle().layers)) {
    map.setLayoutProperty(id, "text-field", UKRAINIAN_NAME);
  }
}
