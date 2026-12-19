// Follows the phone while «Де зарядитись» is open, so distances stay right on the move.
// Started only after a fresh fix, so it shows no popup of its own; stopped when the list closes.
import { useEffect, useRef } from "react";
import type { Point } from "../../app/contracts.ts";
import { savePosition } from "../../state/last-position.ts";
import { movedEnough } from "./start-point.ts";

export function useFollow(active: boolean, origin: Point | null, onOrigin: (point: Point) => void) {
  const latest = useRef({ origin, onOrigin });
  latest.current = { origin, onOrigin };

  useEffect(() => {
    if (!active || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const point = { lat: coords.latitude, lon: coords.longitude };
        savePosition(point);
        if (movedEnough(latest.current.origin, point)) latest.current.onOrigin(point);
      },
      () => {}, // the list keeps the last good point
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 60_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [active]);
}
