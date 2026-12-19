import { useEffect } from "react";
import { useCurrentCity } from "../city-data/use-current-city.ts";
import { activeCitiesNow } from "../city-data/test-city.ts";
import { cityFromPath } from "../features/city/start-city.ts";

/**
 * `/<city>` opens that city (city-boot.ts). The path stays while that city is open; once
 * another city opens, it goes back to `/`, so the address can be shared again.
 */
export function useCityLink(): void {
  const city = useCurrentCity();
  useEffect(() => {
    const linked = cityFromPath(location.pathname, activeCitiesNow());
    if (linked && linked !== city) history.replaceState(null, "", "/");
  }, [city]);
}
