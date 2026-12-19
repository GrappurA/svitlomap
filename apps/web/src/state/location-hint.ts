// The once-only hint on an iPhone home-screen app: the first time the app asks for the phone's
// position, a card offers the guide that stops iOS asking every time.
import { currentPlatform, type Platform } from "./platform.ts";

const KEY = "svitlomap.location-hint-seen";

/** Only the iPhone home-screen app forgets the permission; Android's Chrome remembers it. */
export function hintWanted(platform: Platform, seen: boolean): boolean {
  return platform.os === "ios" && platform.installed && !seen;
}

function seen(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return true; // no storage: better never than every time
  }
}

let showing = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const locationHint = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  getState: () => showing,
  /** Called when a location request starts. */
  noteUse() {
    if (showing || !hintWanted(currentPlatform(), seen())) return;
    showing = true;
    emit();
  },
  close() {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // Shown again at the next start at most.
    }
    showing = false;
    emit();
  },
};
