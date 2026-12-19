// One location request for the city start flow. Never throws; saves a fresh fix.
import type { Point } from "@svitlomap/shared";
import { savePosition } from "../../state/last-position.ts";

export type Fix = { ok: true; point: Point } | { ok: false; denied: boolean };

export function requestFix(timeoutMs: number): Promise<Fix> {
  return new Promise((resolve) => {
    if (!window.isSecureContext || !navigator.geolocation) {
      return resolve({ ok: false, denied: false });
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = { lat: coords.latitude, lon: coords.longitude };
        savePosition(point);
        resolve({ ok: true, point });
      },
      (failure) => resolve({ ok: false, denied: failure.code === failure.PERMISSION_DENIED }),
      // A rough fix is enough to tell a city.
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60_000 },
    );
  });
}
