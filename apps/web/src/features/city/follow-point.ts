// The phone was found at a point: opens the city it is in, when that is not the open one.
import { cityById, cityForPoint, type Point } from "@svitlomap/shared";
import { getCity } from "../../city-data/current-city.ts";
import { activeCitiesNow } from "../../city-data/test-city.ts";
import { showCityToast } from "../../state/city-toast.ts";
import { foundCity } from "./city-actions.ts";
import { switchTarget } from "./start-city.ts";

/** The point is in a city that is not open. Outside all cities: false. */
export function inOtherCity(point: Point): boolean {
  return switchTarget(getCity(), point, activeCitiesNow()) !== null;
}

/** The point is inside the open city. */
export function inOpenCity(point: Point): boolean {
  return cityForPoint(point, activeCitiesNow())?.id === getCity();
}

/** Switches with the message and its way back; `land`: the map goes to the point, not the centre. */
export function openCityAt(point: Point, land: boolean): void {
  const from = cityById(getCity());
  const to = cityById(switchTarget(getCity(), point, activeCitiesNow()));
  if (!from || !to) return;
  foundCity(to.id, land ? point : null);
  showCityToast({ from, to });
}
