// What a tap on the map does: while a new place is being added it only picks its point, and while
// the house of a saved address is being marked it only picks a building. Else a
// place opens its popup, then a building opens its popup; empty ground closes an open popup.
// The point "nearest" is measured from is picked by press and hold (use-map-hold.ts).
import type { Map as MapLibre } from "maplibre-gl";
import { type RefObject, useEffect, useRef } from "react";
import type { PickedBuilding, Point } from "../../app/contracts.ts";
import { buildingAt } from "./building-at.ts";
import type { TappedBuilding } from "./building-target.ts";
import { placeAt } from "./place-layer.ts";

export type Selection =
  | { kind: "place"; id: string }
  | { kind: "building"; building: TappedBuilding }
  | null;

interface TapEvent { point: { x: number; y: number }; lngLat: { lat: number; lng: number } }

export function useMapTap(
  map: MapLibre | null, held: RefObject<boolean>, select: (selection: Selection) => void,
  onTap: () => void, onPlacePoint: ((point: Point) => void) | null,
  onPickBuilding: ((building: PickedBuilding) => void) | null,
): void {
  const latest = useRef({ select, onTap, onPlacePoint, onPickBuilding });
  latest.current = { select, onTap, onPlacePoint, onPickBuilding };
  useEffect(() => {
    if (!map) return;
    const onClick = ({ point, lngLat }: TapEvent) => {
      if (held.current) return; // the end of a press and hold
      const { select: choose, onTap: tapped, onPlacePoint: place } = latest.current;
      const { onPickBuilding: pick } = latest.current;
      if (place) return place({ lat: lngLat.lat, lon: lngLat.lng });
      if (pick) {
        const tappedHouse = buildingAt(map, point.x, point.y);
        if (tappedHouse) pick(tappedHouse);
        return;
      }
      tapped();
      const id = placeAt(map, point.x, point.y);
      if (id) return choose({ kind: "place", id });
      const building = buildingAt(map, point.x, point.y);
      choose(building ? { kind: "building", building } : null);
    };
    map.on("click", onClick);
    return () => {
      map.off("click", onClick);
    };
  }, [map, held]);
}
