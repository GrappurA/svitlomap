// Every place to show: the imported list and the ones users added (from the report feed).
import type { MapPlace } from "@svitlomap/shared";
import { useMemo } from "react";
import { useStaticJson } from "./use-static-json.ts";

export function usePlaces(added: MapPlace[]): MapPlace[] {
  const imported = useStaticJson<MapPlace[]>("/data/places.json").data;
  // The feed is a new object after any report; the list only changes with the places.
  const addedKey = JSON.stringify(added);
  return useMemo(() => [...(imported ?? []), ...added], [imported, addedKey]);
}
