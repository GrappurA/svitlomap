// Pure rules for an added place, used by the form and checked again by the Worker.
import type { Point } from "./geo.ts";
import { SERVICE_AREAS } from "./cities.ts";
import { REPORT_RULES } from "./report-settings.ts";
import type { PlaceCategory } from "./types.ts";

export const PLACE_CATEGORIES: readonly PlaceCategory[] =
  ["cafe", "restaurant", "fast_food", "bar", "library", "other"];

// Control, invisible formatting (bidi overrides, zero width), lone surrogates, line breaks.
const HIDDEN = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u;

/** The trimmed name, or null when it is empty, too long or has hidden characters. */
export function cleanPlaceName(value: unknown): string | null {
  if (typeof value !== "string" || HIDDEN.test(value)) return null;
  const name = value.trim();
  const length = [...name].length; // characters, not UTF-16 units
  return length >= 1 && length <= REPORT_RULES.placeNameMax ? name : null;
}

export function inServiceArea({ lat, lon }: Point): boolean {
  return SERVICE_AREAS.some((area) =>
    lat >= area.minLat && lat <= area.maxLat && lon >= area.minLon && lon <= area.maxLon);
}
