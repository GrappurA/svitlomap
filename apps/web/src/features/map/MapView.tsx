import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";
import { type Map as MapLibre, Marker } from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MapViewProps } from "../../app/contracts.ts";
import { updateBuildingPaint } from "./building-layer.ts";
import { useHighlightMarker } from "./use-highlight-marker.ts";
import { subqueueStatuses } from "./building-paint.ts";
import { placeFeatures, statusKey } from "./place-info.ts";
import { placeAt, setPlaceData } from "./place-layer.ts";
import { useMaplibre } from "./use-maplibre.ts";
import { updateZonePaint } from "./zone-layer.ts";
import { usePlacePopup } from "./use-place-popup.ts";

const FOCUS_ZOOM = 16;

export function MapView(props: MapViewProps) {
  const { places, groups, now, origin, focus, highlight, onClearHighlight, onPickPoint } = props;
  // Recomputed every tick, but the key only changes when some subqueue changes colour.
  const statuses = subqueueStatuses(groups, now);
  const statusesKey = JSON.stringify(statuses);
  const stable = useMemo(() => statuses, [statusesKey]);
  const { containerRef, map } = useMaplibre(stable);

  useEffect(() => {
    if (!map) return;
    updateZonePaint(map, stable);
    updateBuildingPaint(map, stable);
  }, [map, stable]);

  const features = placeFeatures(places, groups, now);
  const placesKey = statusKey(features);
  const featuresRef = useRef(features);
  featuresRef.current = features;
  useEffect(() => {
    if (map) setPlaceData(map, featuresRef.current);
  }, [map, places, placesKey]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(
    () => places.find((place) => place.id === selectedId) ?? null, [places, selectedId],
  );
  usePlacePopup(map, selected, groups, now, () => setSelectedId(null));

  useMapTap(map, selectedId !== null, setSelectedId, onPickPoint, onClearHighlight);
  useOriginMarker(map, origin);
  useHighlightMarker(map, highlight);
  useEffect(() => {
    if (map && focus) {
      map.flyTo({ center: [focus.lon, focus.lat], zoom: Math.max(map.getZoom(), FOCUS_ZOOM) });
    }
  }, [map, focus]);

  return <div ref={containerRef} className="map-view" />;
}

/** A tap on a place opens it; on empty map it closes an open popup, else picks the point. */
function useMapTap(
  map: MapLibre | null, popupOpen: boolean,
  select: (id: string | null) => void, onPickPoint: MapViewProps["onPickPoint"],
  onTap: () => void,
) {
  const latest = useRef({ popupOpen, select, onPickPoint, onTap });
  latest.current = { popupOpen, select, onPickPoint, onTap };
  useEffect(() => {
    if (!map) return;
    const onClick = (event: { point: { x: number; y: number }; lngLat: { lat: number; lng: number } }) => {
      const id = placeAt(map, event.point.x, event.point.y);
      const { popupOpen: open, select: choose, onPickPoint: pick, onTap: tapped } = latest.current;
      tapped();
      if (id) choose(id);
      else if (open) choose(null);
      else pick({ lat: event.lngLat.lat, lon: event.lngLat.lng });
    };
    map.on("click", onClick);
    return () => {
      map.off("click", onClick);
    };
  }, [map]);
}

function useOriginMarker(map: MapLibre | null, origin: MapViewProps["origin"]) {
  useEffect(() => {
    if (!map || !origin) return;
    const element = document.createElement("div");
    element.className = "origin-marker";
    element.setAttribute("aria-label", "Точка відліку");
    const marker = new Marker({ element }).setLngLat([origin.lon, origin.lat]).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, origin]);
}
