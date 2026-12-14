export interface Point { lat: number; lon: number }

const METRES_PER_DEGREE = 111_320;

/** Flat-earth distance, good to a fraction of a percent at city scale. */
export function distanceM(a: Point, b: Point): number {
  const scale = Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.hypot((a.lon - b.lon) * scale, a.lat - b.lat) * METRES_PER_DEGREE;
}
