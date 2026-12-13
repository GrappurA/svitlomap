// A ring around the place picked with «На карті», so it stands out from its neighbours.
import { type Map as MapLibre, Marker } from "maplibre-gl";
import { useEffect } from "react";
import type { Point } from "../../app/contracts.ts";

export function useHighlightMarker(map: MapLibre | null, point: Point | null): void {
  useEffect(() => {
    if (!map || !point) return;
    const element = document.createElement("div");
    element.className = "highlight-marker";
    const marker = new Marker({ element }).setLngLat([point.lon, point.lat]).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, point]);
}
