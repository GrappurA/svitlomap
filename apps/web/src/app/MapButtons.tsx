import type { Point } from "./contracts.ts";
import { LOCATION_MESSAGES, useLocation } from "../features/places/use-location.ts";

/** «Відгук» (bottom left) and «Де я» (bottom right) over the map. */
export function MapButtons(props: {
  origin: Point | null; onAbout(): void; onLocated(point: Point): void;
}) {
  const { busy, problem, request } = useLocation(props.origin, props.onLocated, false);
  return (
    <div className="map-buttons">
      <button className="map-feedback" onClick={props.onAbout}>Відгук</button>
      {problem && <p className="map-locate-problem" role="alert">{LOCATION_MESSAGES[problem]}</p>}
      <button
        className="map-locate" onClick={request} disabled={busy} aria-busy={busy}
        aria-label="Де я" title="Де я"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
          strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" fill="currentColor" />
          <circle cx="12" cy="12" r="8" />
          <path d="M12 1v3M12 20v3M1 12h3M20 12h3" />
        </svg>
      </button>
    </div>
  );
}
