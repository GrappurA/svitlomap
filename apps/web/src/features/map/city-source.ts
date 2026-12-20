// Fills a GeoJSON source from a city file, and again whenever a newer one arrives (an update
// downloaded in the background). MapLibre's worker reads the file from an object URL.
import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl";
import { onCityFile } from "../../city-data/city-files.ts";
import type { FileKey } from "../../city-data/manifest.ts";
import { landingGate } from "./landing-gate.ts";

/** A new empty collection: sources start with it until their file is there. */
export const EMPTY = () => ({ type: "FeatureCollection" as const, features: [] });

/** `afterLanding`: during a flight between cities the file waits for its end (landing-gate.ts). */
export function feedSource(
  map: MapLibre, source: string, key: FileKey, afterLanding = false,
): void {
  const fill = (blob: Blob) => {
    const target = map.style ? map.getSource<GeoJSONSource>(source) : undefined;
    if (!target) return;
    const url = URL.createObjectURL(blob);
    target.setData(url)
      .catch((cause: unknown) => console.warn(source, cause))
      .finally(() => URL.revokeObjectURL(url));
  };
  const stop = onCityFile(key, (file) => {
    // The map may have been removed meanwhile; then it has no sources to fill.
    const target = map.style ? map.getSource<GeoJSONSource>(source) : undefined;
    if (!target) return;
    if (!file) { // another city was opened
      landingGate.drop(source);
      return void target.setData(EMPTY());
    }
    const { blob } = file;
    if (!blob) return;
    if (afterLanding) landingGate.run(source, () => fill(blob));
    else fill(blob);
  });
  map.once("remove", stop);
}
