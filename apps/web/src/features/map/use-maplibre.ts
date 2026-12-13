// Owns the MapLibre instance: created once per mount, layers added once, removed on unmount.
import type { Map as MapLibre } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { addBuildingLayers } from "./building-layer.ts";
import type { SubqueueStatuses } from "./building-paint.ts";
import { createMap, buildingsBeforeId, loadBaseStyle } from "./map-setup.ts";
import { addPlaceLayer } from "./place-layer.ts";

const BUILDINGS_URL = "/data/buildings.geojson";

/** The map once its layers exist; null before that. */
export function useMaplibre(initialStatuses: SubqueueStatuses) {
  const containerRef = useRef<HTMLDivElement>(null);
  const statusesRef = useRef(initialStatuses);
  statusesRef.current = initialStatuses;
  const [map, setMap] = useState<MapLibre | null>(null);

  useEffect(() => {
    let cancelled = false;
    let instance: MapLibre | null = null;
    loadBaseStyle().then((style) => {
      if (cancelled || !containerRef.current) return;
      const created = createMap(containerRef.current, style);
      instance = created;
      created.on("load", () => {
        if (cancelled) return;
        // Absolute URL: MapLibre fetches it from its worker.
        const url = new URL(BUILDINGS_URL, window.location.href).href;
        addBuildingLayers(created, url, statusesRef.current, buildingsBeforeId(created));
        addPlaceLayer(created);
        setMap(created);
      });
    });
    return () => {
      cancelled = true;
      instance?.remove();
      setMap(null);
    };
  }, []);

  return { containerRef, map };
}
