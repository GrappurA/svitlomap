// The phone's location through the browser. Works only over HTTPS or on localhost.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Point } from "../../app/contracts.ts";

export type LocationProblem = "insecure" | "unsupported" | "denied" | "failed";

export const LOCATION_MESSAGES: Record<LocationProblem, string> = {
  insecure: "Місцезнаходження доступне лише через захищене з’єднання (HTTPS) або localhost.",
  unsupported: "Цей браузер не вміє визначати місцезнаходження.",
  denied: "Доступ до місцезнаходження заборонено. Його можна дозволити в налаштуваннях браузера.",
  failed: "Не вдалося визначити місцезнаходження. Спробуйте ще раз.",
};

/** Asks once on opening if there is no origin yet (unless `askOnOpen` is false); request() asks again. */
export function useLocation(
  origin: Point | null, onOrigin: (point: Point) => void, askOnOpen = true,
) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<LocationProblem | null>(null);
  const mounted = useRef(true);
  const asked = useRef(false);
  const latest = useRef({ origin, onOrigin });
  latest.current = { origin, onOrigin };

  const locate = useCallback((automatic: boolean) => {
    if (!window.isSecureContext) return setProblem("insecure");
    if (!navigator.geolocation) return setProblem("unsupported");
    setBusy(true);
    setProblem(null);
    const ask = (precise: boolean) => navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!mounted.current) return;
        setBusy(false);
        // A point chosen while we were waiting wins over the automatic request.
        if (automatic && latest.current.origin) return;
        latest.current.onOrigin({ lat: coords.latitude, lon: coords.longitude });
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
      locate(true);
    }
    return () => {
      mounted.current = false;
    };
  }, [locate, askOnOpen]);

  return { busy, problem, request: () => locate(false) };
}
