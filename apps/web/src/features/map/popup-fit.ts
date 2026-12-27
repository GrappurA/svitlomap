// Moves the map so a popup fits between the app's top controls and the main button, and
// within the sides of the screen.
// MapLibre only flips a popup to the side with more room; it never moves the map for it.
import type { Map as MapLibre, Popup } from "maplibre-gl";
import { coveredEdges } from "./popup-edges.ts";

const MARGIN = 8;

/**
 * Where the anchor point must be on screen, given the popup's height, so the whole popup is
 * visible above or below it; null when it already is. Pure, for tests.
 */
export function anchorTarget(
  y: number, height: number, offset: number, top: number, bottom: number,
): number | null {
  const fitsAbove = y - offset - height >= top;
  const fitsBelow = y + offset + height <= bottom;
  if (fitsAbove || fitsBelow) return null;
  // Too tall for the free space: hang it below the point, from the top. At the bottom MapLibre
  // would flip it below too, off the screen.
  if (top + height + offset > bottom) return y === top ? null : top;
  // Room above the point: the popup then hangs above it, as MapLibre prefers.
  return Math.min(top + height + offset + MARGIN, bottom);
}

/** How far the map must move left (negative: right) so the popup is not cut at a side. */
export function sideShift(left: number, right: number, width: number): number {
  if (left < MARGIN) return left - MARGIN;
  if (right > width - MARGIN) return Math.min(right - (width - MARGIN), left - MARGIN);
  return 0;
}

export function fitPopup(map: MapLibre, popup: Popup, offset: number): void {
  const box = popup.getElement()?.getBoundingClientRect();
  if (!box?.height) return;
  const container = map.getContainer();
  const point = map.project(popup.getLngLat());
  const edges = coveredEdges();
  const bottom = container.clientHeight - edges.bottom;
  const target = anchorTarget(point.y, box.height, offset, edges.top, bottom);
  const dy = target === null ? 0 : point.y - target;
  const dx = sideShift(box.left, box.right, container.clientWidth);
  if (dx || dy) map.panBy([dx, dy], { duration: 250 });
}
