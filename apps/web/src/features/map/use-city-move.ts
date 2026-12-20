// The map goes to the new city when the open city changes (not at the start). It jumps: a flight
// between cities takes seconds and loads the background of everything on the way.
import type { Map as MapLibre } from "maplibre-gl";
import { useEffect, useRef } from "react";
import { takeLanding } from "../../city-data/current-city.ts";
import { useCurrentCity } from "../../city-data/use-current-city.ts";
import { cityCenter } from "./map-setup.ts";
import { FOCUS_ZOOM } from "./map-zoom.ts";

const CITY_ZOOM = 13;

export function useCityMove(map: MapLibre | null): void {
  const city = useCurrentCity();
  const shown = useRef(city); // the city the map was created for
  useEffect(() => {
    if (!map || city === shown.current) return;
    shown.current = city;
    const at = takeLanding();
    map.jumpTo(at
      ? { center: [at.lon, at.lat], zoom: FOCUS_ZOOM }
      : { center: cityCenter(city), zoom: CITY_ZOOM });
  }, [map, city]);
}
