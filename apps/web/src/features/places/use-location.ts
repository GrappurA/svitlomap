// The phone's location through the browser. Works only over HTTPS or on localhost.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Point } from "../../app/contracts.ts";
import { readPosition, savePosition } from "../../state/last-position.ts";
import { locationHint } from "../../state/location-hint.ts";
import { startPoint } from "./start-point.ts";

export type LocationProblem = "insecure" | "unsupported" | "denied" | "failed";

export const LOCATION_MESSAGES: Record<LocationProblem, string> = {
  insecure: "Місцезнаходження доступне лише через захищене з’єднання (HTTPS).",
  unsupported: "Цей браузер не вміє визначати місцезнаходження.",
  denied: "Доступ до місцезнаходження заборонено.",
  failed: "Не вдалося визначити місцезнаходження. Спробуйте ще раз.",
};

/** An older saved point, shown (never set as the origin) while a fresh one is asked for. */
export interface OldPoint { point: Point; minutes: number }

/**
 * On opening with no origin (unless `askOnOpen` is false): a saved point under 5 minutes old is
 * used without asking; otherwise it asks, showing a saved point up to a day old meanwhile.
 * request() always asks. `located` turns true once this hook got a fresh fix.
 */
export function useLocation(
  origin: Point | null, onOrigin: (point: Point) => void, askOnOpen = true,
) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<LocationProblem | null>(null);
  const [old, setOld] = useState<OldPoint | null>(null);
  const [located, setLocated] = useState(false);
  const mounted = useRef(true);
  const asked = useRef(false);
  const latest = useRef({ origin, onOrigin });
  latest.current = { origin, onOrigin };

  const locate = useCallback((automatic: boolean) => {
    if (!window.isSecureContext) return setProblem("insecure");
    if (!navigator.geolocation) return setProblem("unsupported");
    setBusy(true);
    setProblem(null);
    locationHint.noteUse();
    const ask = (precise: boolean) => navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = { lat: coords.latitude, lon: coords.longitude };
        savePosition(point);
        if (!mounted.current) return;
        setBusy(false);
        // A point chosen while we were waiting wins over the automatic request.
        if (automatic && latest.current.origin) return;
        setOld(null);
        setLocated(true);
        latest.current.onOrigin(point);
      },
      (failure) => {
        if (!mounted.current) return;
        const denied = failure.code === failure.PERMISSION_DENIED;
        // Indoors a precise fix often times out; a rough one is enough to sort by distance.
        if (precise && !denied) return ask(false);
        setBusy(false);
        setProblem(denied ? "denied" : "failed");
      },
      {
        enableHighAccuracy: precise,
        timeout: precise ? 10_000 : 15_000,
        maximumAge: precise ? 60_000 : 300_000,
      },
    );
    ask(true);
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (askOnOpen && !asked.current && !latest.current.origin) {
      asked.current = true;
      const start = startPoint(readPosition(), Date.now());
      if (start.kind === "use") {
        latest.current.onOrigin(start.point);
      } else {
        if (start.kind === "show") setOld({ point: start.point, minutes: start.minutes });
        locate(true);
      }
    }
    return () => {
      mounted.current = false;
    };
  }, [locate, askOnOpen]);

  return { busy, problem, old, located, request: () => locate(false) };
}
