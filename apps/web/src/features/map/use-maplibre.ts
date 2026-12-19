// Owns the MapLibre instance: created once per mount, layers added once, removed on unmount.
import type { Map as MapLibre } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { applyUkrainianLabels } from "./basemap-labels.ts";
import { addBuildingLayers } from "./building-layer.ts";
import type { SubqueueStatuses } from "./building-paint.ts";
import { addLoneLayer } from "./lone-layer.ts";
import { createMap, buildingsBeforeId, loadBaseStyle } from "./map-setup.ts";
import { addPlaceLayer } from "./place-layer.ts";
import { addZoneLayers } from "./zone-layer.ts";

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
        applyUkrainianLabels(created);
        // Zones first, so the buildings fading in are drawn over them; both under the labels.
        const beforeId = buildingsBeforeId(created);
        // Their files come from the city data (src/city-data/), each as soon as it is there.
        addZoneLayers(created, statusesRef.current, beforeId);
        addBuildingLayers(created, statusesRef.current, beforeId);
        addPlaceLayer(created);
        addLoneLayer(created); // under the places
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
