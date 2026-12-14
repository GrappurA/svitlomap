// Line names for the service worker, which cannot read localStorage. They stay on the phone.
// public/push-handler.js reads the same cache and address.
import type { SavedLine } from "./line-model.ts";

export const NAMES_CACHE = "svitlomap-alerts";
export const NAMES_URL = "/alert-names.json";

export function lineNames(lines: SavedLine[]): Record<string, string> {
  return Object.fromEntries(lines.map((line) => [line.id, line.name]));
}

let last: Promise<void> = Promise.resolve(); // in order, so an older list cannot win

/** Failure only costs the name in a notification. */
export function writeLineNames(lines: SavedLine[]): Promise<void> {
  const body = JSON.stringify(lineNames(lines));
  last = last.then(async () => {
    if (!("caches" in globalThis)) return;
    const cache = await caches.open(NAMES_CACHE);
    await cache.put(NAMES_URL, new Response(body, {
      headers: { "content-type": "application/json" },
    }));
  }).catch(() => {});
  return last;
}
