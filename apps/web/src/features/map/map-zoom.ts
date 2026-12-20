// Zoom levels shared by the map layers: block zones when far, buildings when near, a cross-fade
// between. Pure expressions only.
import type { ExpressionSpecification } from "maplibre-gl";

/** A point the map is taken to (an address, a place, the phone) is shown at least this near. */
export const FOCUS_ZOOM = 16;
/** Below this zoom only zones show; place dots appear from here. */
export const FADE_START = 14;
/** From this zoom only buildings show. */
export const FADE_END = 15;

/** Opacity that is `value` up to FADE_START and 0 from FADE_END. */
export function fadeOut(value: number): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"], FADE_START, value, FADE_END, 0];
}

/** Opacity that is 0 up to FADE_START and `value` from FADE_END. */
export function fadeIn(value: number): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"], FADE_START, 0, FADE_END, value];
}

/** Buildings can be tapped from here, half-way through the fade; below it zones are tapped through. */
export const BUILDING_TAP_ZOOM = (FADE_START + FADE_END) / 2;
