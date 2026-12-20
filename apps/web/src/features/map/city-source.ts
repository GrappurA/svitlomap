// Fills a GeoJSON source from a city file, and again whenever a newer one arrives (an update
// downloaded in the background). MapLibre's worker reads the file from an object URL.
import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl";
import { onCityFile } from "../../city-data/city-files.ts";
import type { FileKey } from "../../city-data/manifest.ts";

/** A new empty collection: sources start with it until their file is there. */
export const EMPTY = () => ({ type: "FeatureCollection" as const, features: [] });

export function feedSource(map: MapLibre, source: string, key: FileKey): void {
  const stop = onCityFile(key, (file) => {
    // The map may have been removed meanwhile; then it has no sources to fill.
    const target = map.style ? map.getSource<GeoJSONSource>(source) : undefined;
    if (!target) return;
    if (!file) return void target.setData(EMPTY()); // another city was opened
    if (!file.blob) return;
    const url = URL.createObjectURL(file.blob);
    target.setData(url)
      .catch((cause: unknown) => console.warn(source, cause))
      .finally(() => URL.revokeObjectURL(url));
  });
  map.once("remove", stop);
}
