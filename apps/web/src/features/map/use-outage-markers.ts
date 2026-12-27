// Keeps the red dots in step with the company's list and the clock.
import type { Map as MapLibre } from "maplibre-gl";
import { useContext, useEffect, useMemo, useRef } from "react";
import { offNow } from "../../app/outage-text.ts";
import { OutagesContext } from "../../state/outages.ts";
import { setOutageData } from "./outage-layer.ts";

export function useOutageMarkers(map: MapLibre | null, now: Date): void {
  const notices = useContext(OutagesContext);
  const points = useMemo(() => offNow(notices, now), [notices, now]);
  const latest = useRef(points);
  latest.current = points;
  const key = points.join("|");
  useEffect(() => {
    if (map) setOutageData(map, latest.current);
  }, [map, key]);
}
