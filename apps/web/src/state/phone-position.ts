// The phone's position, asked for when a report is sent. It is only passed to the server for
// its distance check; nothing here keeps it.
import type { Point } from "@svitlomap/shared";

export type PositionProblem = "location_insecure" | "location_unsupported" | "location_denied"
  | "location_failed";

export type PositionResult = { ok: true; point: Point } | { ok: false; problem: PositionProblem };

export function phonePosition(): Promise<PositionResult> {
  if (!window.isSecureContext) return Promise.resolve({ ok: false, problem: "location_insecure" });
  if (!navigator.geolocation) return Promise.resolve({ ok: false, problem: "location_unsupported" });
  return new Promise((resolve) => {
    const ask = (precise: boolean) => navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ ok: true, point: { lat: coords.latitude, lon: coords.longitude } }),
      (failure) => {
        const denied = failure.code === failure.PERMISSION_DENIED;
        // Indoors a precise fix often times out; a rough one is usually within 300 m.
        if (precise && !denied) return ask(false);
        resolve({ ok: false, problem: denied ? "location_denied" : "location_failed" });
      },
      {
        enableHighAccuracy: precise,
        timeout: precise ? 10_000 : 15_000,
        maximumAge: precise ? 60_000 : 120_000,
      },
    );
    ask(true);
  });
}
