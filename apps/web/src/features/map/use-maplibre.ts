// Owns the MapLibre instance: created once per mount, layers added once, removed on unmount.
import type { Map as MapLibre } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { buildingsBeforeId, loadBaseStyle } from "./base-style.ts";
import { addBuildingLayers } from "./building-layer.ts";
import type { SubqueueStatuses } from "./building-paint.ts";
import { addLoneLayer } from "./lone-layer.ts";
import { createMap } from "./map-setup.ts";
import { addOutageLayer } from "./outage-layer.ts";
import { addPlaceLayer } from "./place-layer.ts";
import { addZoneLayers } from "./zone-layer.ts";
import { reportZonesDrawn } from "./zones-drawn.ts";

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
      // Not "load": that one also waits for the background tiles, which would hold our colours back.
      created.once("style.load", () => {
        if (cancelled) return;
        // Zones first, so the buildings fading in are drawn over them; both under the labels.
        const beforeId = buildingsBeforeId(style.layers);
        // Their files come from the city data (src/city-data/), each as soon as it is there.
        addZoneLayers(created, statusesRef.current, beforeId);
        addBuildingLayers(created, statusesRef.current, beforeId);
        addPlaceLayer(created);
        addOutageLayer(created); // under the places
        addLoneLayer(created); // under the places, over the outages
        reportZonesDrawn(created);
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
