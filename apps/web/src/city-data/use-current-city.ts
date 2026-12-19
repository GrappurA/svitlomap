import { useSyncExternalStore } from "react";
import { getCity, subscribeCity } from "./current-city.ts";

/** The id of the open city; the screen redraws when it changes. */
export function useCurrentCity(): string {
  return useSyncExternalStore(subscribeCity, getCity);
}
