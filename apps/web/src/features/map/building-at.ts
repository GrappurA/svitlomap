// The building under a tap, read back from the map. None while the block zones show.
import type { FilterSpecification, Map as MapLibre } from "maplibre-gl";
import { BUILDINGS_FILL, UNLISTED_FILL } from "./building-layer.ts";
import { onBuilding, ringsOf } from "./building-shape.ts";
import { type TappedBuilding, tappedBuilding } from "./building-target.ts";
import { BUILDING_TAP_ZOOM } from "./map-zoom.ts";

export function buildingAt(map: MapLibre, x: number, y: number): TappedBuilding | null {
  if (!map.getLayer(BUILDINGS_FILL) || map.getZoom() < BUILDING_TAP_ZOOM) return null;
  const hit = map.queryRenderedFeatures([x, y], { layers: [BUILDINGS_FILL, UNLISTED_FILL] })[0];
  const id = Number(hit?.id);
  if (!hit || !Number.isFinite(id)) return null;
  // The tapped piece may be cut at a tile edge: gather every loaded piece of the building.
  const filter = ["==", ["id"], id] as FilterSpecification;
  const pieces = map.querySourceFeatures(hit.source, { filter });
  const parts = pieces.length ? pieces : [hit];
  const building = tappedBuilding(id, parts);
  const rings = parts.map((piece) => ringsOf((piece.geometry as { coordinates?: unknown }).coordinates));
  return building && { ...building, covers: onBuilding(rings, building) };
}
