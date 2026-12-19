import type { Point } from "./contracts.ts";
import { LOCATION_MESSAGES, useLocation } from "../features/places/use-location.ts";

/** «Де я», and the reason when the phone gives no position, with the guide if `onHelp` is given. */
export function LocateButton(props: {
  origin: Point | null; onLocated(point: Point): void; onHelp?(): void;
}) {
  const { busy, problem, request } = useLocation(props.origin, props.onLocated, false);
  const help = props.onHelp && (problem === "denied" || problem === "failed");
  return (
    <>
      {problem && (
        <p className="map-locate-problem" role="alert">
          {LOCATION_MESSAGES[problem]}{" "}
          {help && <button className="link-button" onClick={props.onHelp}>Як дозволити</button>}
        </p>
      )}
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
    </>
  );
}
