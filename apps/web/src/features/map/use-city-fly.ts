// The map goes to the new city's centre when the open city changes (not at the start).
import type { Map as MapLibre } from "maplibre-gl";
import { useEffect, useRef } from "react";
import { useCurrentCity } from "../../city-data/use-current-city.ts";
import { cityCenter } from "./map-setup.ts";

const CITY_ZOOM = 13;

export function useCityFly(map: MapLibre | null): void {
  const city = useCurrentCity();
  const shown = useRef(city); // the city the map was created for
  useEffect(() => {
    if (!map || city === shown.current) return;
    shown.current = city;
    map.flyTo({ center: cityCenter(city), zoom: CITY_ZOOM });
  }, [map, city]);
}
