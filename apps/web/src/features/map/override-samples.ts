// Pure: turning building features read back from the map into BuildingSamples.
// Features come cut into tile pieces, so the pieces of one building are merged by id and its
// position is the middle of their joint bounding box: the same whichever tiles are loaded.
import type { Subqueue } from "@svitlomap/shared";
import type { BuildingSample } from "./override-rules.ts";

/** The parts of a GeoJSON feature this module reads. */
export interface QueriedFeature {
  id?: string | number;
  properties: Record<string, unknown> | null;
  geometry: { type: string; coordinates?: unknown };
}

interface Box { minLon: number; minLat: number; maxLon: number; maxLat: number }

/** Cached buildings: their subqueues and the box of every piece seen so far. */
export type SampleCache = Map<number, { q: Subqueue[]; box: Box }>;

/** q may come back as an array or as its JSON string. */
export function parseQ(value: unknown): Subqueue[] {
  if (Array.isArray(value)) return value.map(String) as Subqueue[];
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed.map(String) as Subqueue[]) : [];
  } catch {
    return [];
  }
}

/** Bounding box of every [lon, lat] pair in nested coordinate arrays. */
export function boxOf(coordinates: unknown): Box | null {
  let box: Box | null = null;
  const visit = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    if (typeof value[0] === "number" && typeof value[1] === "number") {
      const [lon, lat] = value as [number, number];
      if (!box) box = { minLon: lon, minLat: lat, maxLon: lon, maxLat: lat };
      else {
        box.minLon = Math.min(box.minLon, lon);
        box.maxLon = Math.max(box.maxLon, lon);
        box.minLat = Math.min(box.minLat, lat);
        box.maxLat = Math.max(box.maxLat, lat);
      }
      return;
    }
    for (const item of value) visit(item);
  };
  visit(coordinates);
  return box;
}

/** Adds queried pieces to the cache. Features without a numeric id or subqueue are skipped. */
export function addPieces(cache: SampleCache, features: readonly QueriedFeature[]): void {
  for (const feature of features) {
    const id = typeof feature.id === "number" ? feature.id : Number(feature.id);
    if (!Number.isFinite(id)) continue;
    const box = boxOf(feature.geometry.coordinates);
    if (!box) continue;
    const held = cache.get(id);
    if (held) {
      held.box = {
        minLon: Math.min(held.box.minLon, box.minLon), minLat: Math.min(held.box.minLat, box.minLat),
        maxLon: Math.max(held.box.maxLon, box.maxLon), maxLat: Math.max(held.box.maxLat, box.maxLat),
      };
      continue;
    }
    const q = parseQ(feature.properties?.q);
    if (q.length) cache.set(id, { q, box });
  }
}

export function* samples(cache: SampleCache): Generator<BuildingSample> {
  for (const [id, { q, box }] of cache) {
    yield { id, q, lat: (box.minLat + box.maxLat) / 2, lon: (box.minLon + box.maxLon) / 2 };
  }
}
