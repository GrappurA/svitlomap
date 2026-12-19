// The phone's last known position, kept on this phone only, so «Де зарядитись» need not ask again
// within minutes. One point and its time, overwritten by each fix. Reports never read it.
import type { Point } from "@svitlomap/shared";

const KEY = "svitlomap.last-position";

export interface SavedPosition { lat: number; lon: number; at: number }

export function parsePosition(raw: string | null): SavedPosition | null {
  if (!raw) return null;
  try {
    const { lat, lon, at } = JSON.parse(raw) as Partial<SavedPosition>;
    const ok = [lat, lon, at].every((value) => typeof value === "number" && Number.isFinite(value));
    return ok ? { lat: lat!, lon: lon!, at: at! } : null;
  } catch {
    return null;
  }
}

export function readPosition(): SavedPosition | null {
  try {
    return parsePosition(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function savePosition({ lat, lon }: Point, at = Date.now()): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ lat, lon, at }));
  } catch {
    // No storage: the next opening simply asks again.
  }
}
