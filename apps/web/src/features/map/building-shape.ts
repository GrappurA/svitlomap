// Pure: is a point on a building? Our house positions are the outline's centre of mass, which an
// L-shaped house may not cover, so a point close to that centre counts too.
import { distanceM } from "@svitlomap/shared";
import type { Point } from "../../app/contracts.ts";

/** Pieces cut at tile edges move the centre a little. */
const NEAR_CENTRE_M = 6;

type Ring = readonly (readonly [number, number])[];

/** Every ring of nested GeoJSON coordinates. */
export function ringsOf(coordinates: unknown): Ring[] {
  if (!Array.isArray(coordinates) || !Array.isArray(coordinates[0])) return [];
  return typeof coordinates[0][0] === "number" ? [coordinates as unknown as Ring] : coordinates.flatMap(ringsOf);
}

function crosses(ring: Ring, { lat, lon }: Point): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i]!, [x2, y2] = ring[j]!;
    if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

/** Twice the ring's area and its centre of mass, measured from `base` to keep the digits. */
function massOf(ring: Ring, base: Point): { area: number; lat: number; lon: number } {
  let area = 0, lat = 0, lon = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const x1 = ring[j]![0] - base.lon, y1 = ring[j]![1] - base.lat;
    const x2 = ring[i]![0] - base.lon, y2 = ring[i]![1] - base.lat;
    const cross = x1 * y2 - x2 * y1;
    area += cross;
    lon += (x1 + x2) * cross;
    lat += (y1 + y2) * cross;
  }
  return area ? { area: Math.abs(area), lat: lat / (3 * area), lon: lon / (3 * area) } : { area: 0, lat: 0, lon: 0 };
}

/** Centre of mass of the outer rings (the first of each piece); `middle` when they have no area. */
function centreOf(pieces: readonly Ring[][], middle: Point): Point {
  const masses = pieces.flatMap((rings) => (rings[0] ? [massOf(rings[0], middle)] : []));
  const total = masses.reduce((sum, one) => sum + one.area, 0);
  if (!total) return middle;
  const mean = (key: "lat" | "lon") => masses.reduce((sum, one) => sum + one[key] * one.area, 0) / total;
  return { lat: middle.lat + mean("lat"), lon: middle.lon + mean("lon") };
}

/** `pieces`: the rings of each tile piece; within a piece a hole turns inside to outside. */
export function onBuilding(pieces: readonly Ring[][], middle: Point): (point: Point) => boolean {
  const centre = centreOf(pieces, middle);
  return (point) => distanceM(point, centre) <= NEAR_CENTRE_M
    || pieces.some((rings) => rings.filter((ring) => crosses(ring, point)).length % 2 === 1);
}
