// Pure parsing and validation of query parameters.
export { searchWords } from "@svitlomap/shared";

export function positiveInteger(text: string | null): number | null {
  if (text === null || !/^[1-9]\d{0,8}$/.test(text)) return null;
  return Number(text);
}

export interface Bbox { minLon: number; minLat: number; maxLon: number; maxLat: number }

export function parseBbox(text: string | null): Bbox | null {
  const parts = text?.split(",") ?? [];
  if (parts.length !== 4 || parts.some((part) => part.trim() === "")) return null;
  const [minLon, minLat, maxLon, maxLat] = parts.map(Number) as [number, number, number, number];
  // Comparisons with NaN are false, so this also rejects non-numbers.
  const valid =
    minLon >= -180 && maxLon <= 180 && minLat >= -90 && maxLat <= 90 &&
    minLon < maxLon && minLat < maxLat;
  return valid ? { minLon, minLat, maxLon, maxLat } : null;
}
