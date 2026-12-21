// Pure decisions of the city start flow (docs/next-features-plan.md, feature 2). Nothing here
// touches the phone: the callers give the facts and carry out the answer.
import { type City, cityForPoint, type Point } from "@svitlomap/shared";
import type { CityChoice } from "../../state/city-choice.ts";
import type { SavedPosition } from "../../state/last-position.ts";

export const FIX_FRESH_MS = 24 * 3_600_000; // a saved fix this young decides without asking
export const CHECK_LIMIT_MS = 10_000;       // the start-up check gives up after this

/** What happens after the saved city opens: nothing, a background check, or a screen. */
export type StartNext = "none" | "check" | "ask" | "picker";
export interface StartPlan {
  city: string;                // opened at once
  save: CityChoice | null;     // written now, null: left as it is
  next: StartNext;
}

/** `/lviv` or `/lviv/` → the id of an active city; anything else → null. */
export function cityFromPath(pathname: string, active: readonly City[]): string | null {
  const id = /^\/([a-z-]+)\/?$/.exec(pathname)?.[1];
  return active.find((city) => city.id === id)?.id ?? null;
}

export function planStart(input: {
  link: string | null;               // the city of a `/<city>` link, if any
  choice: CityChoice | null;
  active: readonly City[];
  fix: SavedPosition | null;
  now: number;
}): StartPlan {
  const { link, choice, active, fix, now } = input;
  const first = active[0]!.id;
  // Only one city counts: the app opens it as always, with no picker, chip or ask.
  if (active.length < 2) return { city: first, save: null, next: "none" };

  const known = (id: string) => active.some((city) => city.id === id);
  if (link && known(link)) {
    return {
      city: link, next: "none",
      save: { city: link, by: "hand", locationOk: choice?.locationOk ?? true },
    };
  }
  if (choice && known(choice.city)) {
    const check = choice.by === "auto" && choice.locationOk;
    return { city: choice.city, save: null, next: check ? "check" : "none" };
  }
  // First open (or the saved city no longer counts).
  const age = fix ? now - fix.at : -1;
  if (fix && age >= 0 && age < FIX_FRESH_MS) {
    const city = cityForPoint(fix, active);
    if (city) {
      return {
        city: city.id, next: "none", save: { city: city.id, by: "auto", locationOk: true },
      };
    }
    return { city: first, save: null, next: "picker" };
  }
  return { city: first, save: null, next: choice?.locationOk === false ? "picker" : "ask" };
}

/** The start-up check found the phone in another city: its id to switch to, else null. */
export function switchTarget(
  current: string, point: Point, active: readonly City[],
): string | null {
  const found = cityForPoint(point, active);
  return found && found.id !== current ? found.id : null;
}
