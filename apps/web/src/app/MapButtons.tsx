import type { Point } from "./contracts.ts";
import { LocateButton } from "./LocateButton.tsx";

/** «Відгук» (bottom left) and «Де я» (bottom right) over the map. */
export function MapButtons(props: {
  origin: Point | null; onAbout(): void; onLocated(point: Point): void; onHelp(): void;
}) {
  return (
    <div className="map-buttons">
      <button className="map-feedback" onClick={props.onAbout}>Відгук</button>
      <LocateButton origin={props.origin} onLocated={props.onLocated} onHelp={props.onHelp} />
    </div>
  );
}
