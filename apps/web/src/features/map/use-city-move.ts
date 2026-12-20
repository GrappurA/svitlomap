// The map flies to the new city when the open city changes (not at the start), in a fixed time
// (city-flight.ts). The city's data starts loading at the tap, not after the flight.
import type { Map as MapLibre } from "maplibre-gl";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import { takeLanding } from "../../city-data/current-city.ts";
import { useCurrentCity } from "../../city-data/use-current-city.ts";
import { useCityPickerOpen } from "../../state/city-picker.ts";
import { CITY_FLIGHT_MS, type CityFlight, cityFlightEasing } from "./city-flight.ts";
import { createFlightPicture } from "./flight-picture.ts";
import { landingGate } from "./landing-gate.ts";
import { cityCenter } from "./map-setup.ts";
import { FOCUS_ZOOM } from "./map-zoom.ts";

const CITY_ZOOM = 13;

/** Returns the last flight, for other moves of the map to respect. */
export function useCityMove(map: MapLibre | null): RefObject<CityFlight | null> {
  const city = useCurrentCity();
  const shown = useRef(city); // the city the map was created for
  const flight = useRef<CityFlight | null>(null);
  const picture = useMemo(() => (map ? createFlightPicture(map) : null), [map]);
  const picking = useCityPickerOpen();
  useEffect(() => {
    if (picking) picture?.load(); // a switch is likely: there in time for it
  }, [picture, picking]);
  useEffect(() => () => landingGate.land(), [map]); // nothing waits for a map that is gone
  useEffect(() => {
    if (!map || city === shown.current) return;
    shown.current = city;
    const to = takeLanding();
    flight.current = { to, ends: performance.now() + CITY_FLIGHT_MS };
    map.flyTo({
      center: to ? [to.lon, to.lat] : cityCenter(city),
      zoom: to ? FOCUS_ZOOM : CITY_ZOOM,
      duration: CITY_FLIGHT_MS,
      easing: cityFlightEasing,
    });
    // After `flyTo`: it ends the flight before this one. With reduced motion the map has jumped.
    if (!map.isMoving()) return;
    landingGate.takeOff();
    picture?.takeOff();
    map.once("moveend", () => {
      landingGate.land();
      picture?.land();
    });
  }, [map, city]);
  return flight;
}
