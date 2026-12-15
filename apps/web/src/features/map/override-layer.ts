// Map side of report overrides: reading loaded buildings back, and writing feature state and
// the override stripes layer. No rules here; see override-rules.ts.
import type { FilterSpecification, Map as MapLibre } from "maplibre-gl";
import type { Subqueue } from "@svitlomap/shared";
import { BUILDINGS_SOURCE, OVERRIDE_STRIPES, UNLISTED_SOURCE } from "./building-layer.ts";
import { diffOverrides } from "./override-rules.ts";
import {
  OVERRIDE_KEY, overrideStripeFilter, overrideStripePattern, stripedKey, stripedOverrides,
} from "./override-paint.ts";
import type { QueriedFeature } from "./override-samples.ts";

/**
 * Filter for buildings holding any of these subqueues (q searched as text, see building-paint)
 * or having one of these ids.
 */
export function sampleFilter(
  subqueues: readonly Subqueue[], ids: readonly number[],
): FilterSpecification {
  const terms: unknown[] = subqueues.map(
    (s) => ["in", JSON.stringify(s), ["to-string", ["get", "q"]]],
  );
  if (ids.length) terms.push(["in", ["id"], ["literal", ids]]);
  return (terms.length === 1 ? terms[0] : ["any", ...terms]) as FilterSpecification;
}

/**
 * Pieces of loaded buildings that the filter above matches. Only those with a subqueue: the
 * rules need nothing but the id of the others.
 */
export function queryBuildings(
  map: MapLibre, subqueues: readonly Subqueue[], ids: readonly number[],
): QueriedFeature[] {
  if ((!subqueues.length && !ids.length) || !map.getSource(BUILDINGS_SOURCE)) return [];
  return map.querySourceFeatures(BUILDINGS_SOURCE, { filter: sampleFilter(subqueues, ids) });
}

/** Moves the map from `before` to `after`; returns the striped key now shown. */
export function applyOverrides(
  map: MapLibre, before: ReadonlyMap<number, number>, after: ReadonlyMap<number, number>,
  shownStripes: string,
): string {
  if (!map.getSource(BUILDINGS_SOURCE)) return shownStripes;
  const { set, clear } = diffOverrides(before, after);
  // A building is in one of the two sources; state for an id a source lacks does nothing.
  for (const source of [BUILDINGS_SOURCE, UNLISTED_SOURCE]) {
    for (const id of clear) map.removeFeatureState({ source, id }, OVERRIDE_KEY);
    for (const [id, mask] of set) map.setFeatureState({ source, id }, { [OVERRIDE_KEY]: mask });
  }
  const groups = stripedOverrides(after);
  const key = stripedKey(groups);
  if (key === shownStripes || !map.getLayer(OVERRIDE_STRIPES)) return key;
  // Changing these makes MapLibre re-lay out the source's loaded tiles, as a schedule change
  // does, so it only happens when the striped set itself changes.
  map.setFilter(OVERRIDE_STRIPES, overrideStripeFilter(groups));
  map.setPaintProperty(OVERRIDE_STRIPES, "fill-pattern", overrideStripePattern(groups));
  map.setLayoutProperty(OVERRIDE_STRIPES, "visibility", groups.size ? "visible" : "none");
  return key;
}
