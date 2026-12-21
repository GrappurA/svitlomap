// Basemap labels in Ukrainian only. The OpenFreeMap style shows latin and local names together;
// every symbol layer whose text uses a name gets Ukrainian (or the local name) instead.
// Road shields and house numbers (ref, housenumber) are left alone.
import type { ExpressionSpecification, LayerSpecification } from "maplibre-gl";

export const UKRAINIAN_NAME: ExpressionSpecification = ["coalesce", ["get", "name:uk"], ["get", "name"]];

/** Ids of symbol layers whose text-field mentions a name property. Pure. */
export function nameLabelLayers(layers: readonly LayerSpecification[]): string[] {
  return layers
    .filter((layer) => layer.type === "symbol")
    .filter((layer) => /\bname/.test(JSON.stringify(layer.layout?.["text-field"] ?? "")))
    .map((layer) => layer.id);
}

/** Pure: the same layers with Ukrainian names. */
export function withUkrainianLabels(layers: readonly LayerSpecification[]): LayerSpecification[] {
  const ids = new Set(nameLabelLayers(layers));
  return layers.map((layer) => layer.type === "symbol" && ids.has(layer.id)
    ? { ...layer, layout: { ...layer.layout, "text-field": UKRAINIAN_NAME } } : layer);
}
