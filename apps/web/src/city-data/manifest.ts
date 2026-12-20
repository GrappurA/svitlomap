// A city set's manifest: which file holds what, under hashed names, with sizes for the progress.
// Asked fresh at every start; null when offline or broken (the saved files are shown then).
import { cityFolder, dataCityOf } from "./current-city.ts";

/** In load order: zones show at the start zoom, coloured buildings next, grey ones last. */
export const FILE_KEYS = ["zones", "places", "buildings", "streets", "unlisted"] as const;
export type FileKey = (typeof FILE_KEYS)[number];

export interface FileEntry {
  name: string;   // e.g. zones.1c7731dd36.geojson
  size: number;   // bytes as stored
  packed: number; // bytes of the Brotli copy
}
export interface CityManifest { city: string; files: Record<FileKey, FileEntry> }

function isEntry(value: unknown, key: string): value is FileEntry {
  const entry = value as FileEntry | null;
  return typeof entry?.name === "string" && entry.name.startsWith(`${key}.`)
    && !entry.name.includes("/") && typeof entry.size === "number";
}

/** Pure: the manifest if it has every file, else null. */
export function readManifest(value: unknown, city: string): CityManifest | null {
  const manifest = value as CityManifest | null;
  if (manifest?.city !== city || typeof manifest.files !== "object" || !manifest.files) return null;
  return FILE_KEYS.every((key) => isEntry(manifest.files[key], key)) ? manifest : null;
}

const TIMEOUT_MS = 10_000; // a stuck network must not keep the saved map from settling

export async function fetchManifest(city: string, stop?: AbortSignal): Promise<CityManifest | null> {
  const abort = new AbortController(); // AbortSignal.timeout is missing before iOS 16
  stop?.addEventListener("abort", () => abort.abort(), { once: true });
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const url = `${cityFolder(city)}manifest.json`;
    const response = await fetch(url, { cache: "no-cache", signal: abort.signal });
    return response.ok ? readManifest(await response.json(), dataCityOf(city)) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
