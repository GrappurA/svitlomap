// Every place to show: the imported list and the ones users added (from the report feed).
import type { MapPlace } from "@svitlomap/shared";
import { useMemo } from "react";
import { useCityJson } from "../city-data/use-city-file.ts";

export function usePlaces(added: MapPlace[]): MapPlace[] {
  const imported = useCityJson<MapPlace[]>("places").data;
  // The feed is a new object after any report; the list only changes with the places.
  const addedKey = JSON.stringify(added);
  return useMemo(() => [...(imported ?? []), ...added], [imported, addedKey]);
}
