// Which cities' schedules the screen needs: the open city's data set, and the cities of saved
// lines (their cards show their own hours). Others fetch nothing.
import { useMemo } from "react";
import { dataCityOf } from "../city-data/current-city.ts";
import { useCurrentCity } from "../city-data/use-current-city.ts";
import { lineCity } from "../features/lines/line-city.ts";
import { useLines } from "../features/lines/use-lines.ts";

export function useNeededCities(): { open: string; needed: ReadonlySet<string> } {
  const open = dataCityOf(useCurrentCity());
  const { lines } = useLines();
  const needed = useMemo(
    () => new Set([open, ...lines.map((line) => dataCityOf(lineCity(line)))]), [open, lines]);
  return { open, needed };
}
