// What a tap on the map does: while a new place is being added it only picks its point. Else a place opens its popup, then a building opens its popup;
// empty ground closes an open popup, else picks the point "nearest" is measured from.
import type { Map as MapLibre } from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { Point } from "../../app/contracts.ts";
import { buildingAt } from "./building-at.ts";
import type { TappedBuilding } from "./building-target.ts";
import { placeAt } from "./place-layer.ts";

export type Selection =
  | { kind: "place"; id: string }
  | { kind: "building"; building: TappedBuilding }
  | null;

interface TapEvent { point: { x: number; y: number }; lngLat: { lat: number; lng: number } }

export function useMapTap(
  map: MapLibre | null, popupOpen: boolean, select: (selection: Selection) => void,
  onPickPoint: (point: Point) => void, onTap: () => void,
  onPlacePoint: ((point: Point) => void) | null,
): void {
  const latest = useRef({ popupOpen, select, onPickPoint, onTap, onPlacePoint });
  latest.current = { popupOpen, select, onPickPoint, onTap, onPlacePoint };
  useEffect(() => {
    if (!map) return;
    const onClick = ({ point, lngLat }: TapEvent) => {
      const {
        popupOpen: open, select: choose, onPickPoint: pick, onTap: tapped, onPlacePoint: place,
      } = latest.current;
      if (place) return place({ lat: lngLat.lat, lon: lngLat.lng });
      tapped();
      const id = placeAt(map, point.x, point.y);
      if (id) return choose({ kind: "place", id });
      const building = buildingAt(map, point.x, point.y);
      if (building) return choose({ kind: "building", building });
      if (open) choose(null);
      else pick({ lat: lngLat.lat, lon: lngLat.lng });
    };
    map.on("click", onClick);
    return () => {
      map.off("click", onClick);
    };
  }, [map]);
}
