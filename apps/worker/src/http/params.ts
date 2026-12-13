// Pure parsing and validation of query parameters.
import { streetKey } from "@svitlomap/shared";

const MAX_QUERY_LENGTH = 100;
const MAX_QUERY_WORDS = 6;

export function searchWords(query: string): string[] {
  return streetKey(query.slice(0, MAX_QUERY_LENGTH)).words.slice(0, MAX_QUERY_WORDS);
}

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
