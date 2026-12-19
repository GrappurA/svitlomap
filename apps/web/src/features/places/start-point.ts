// Pure choices for «Де зарядитись»: what to start from on opening, and when a followed phone has
// moved far enough to re-sort (feature 1, docs/next-features-plan.md).
import type { Point } from "../../app/contracts.ts";
import type { SavedPosition } from "../../state/last-position.ts";
import { distanceMeters } from "./nearest.ts";

export const FRESH_MS = 5 * 60_000;      // used as is, nothing asked
export const SHOW_MS = 24 * 3_600_000;   // shown with its age while asking
export const MOVE_METERS = 50;

export type StartPoint =
  | { kind: "use"; point: Point }
  | { kind: "show"; point: Point; minutes: number }
  | { kind: "ask" };

export function startPoint(saved: SavedPosition | null, now: number): StartPoint {
  if (!saved) return { kind: "ask" };
  const age = now - saved.at;
  const point = { lat: saved.lat, lon: saved.lon };
  if (age < 0) return { kind: "ask" }; // the clock was moved back
  if (age < FRESH_MS) return { kind: "use", point };
  if (age < SHOW_MS) return { kind: "show", point, minutes: Math.floor(age / 60_000) };
  return { kind: "ask" };
}

export function movedEnough(from: Point | null, to: Point): boolean {
  return !from || distanceMeters(from, to) >= MOVE_METERS;
}

/** «Показано за вашим місцем 20 хв тому», the age of an old point shown while asking. */
export function oldPointText(minutes: number, busy: boolean): string {
  const age = minutes < 60 ? `${minutes} хв` : `${Math.floor(minutes / 60)} год`;
  return `Показано за вашим місцем ${age} тому.` + (busy ? " Уточнюємо…" : "");
}
