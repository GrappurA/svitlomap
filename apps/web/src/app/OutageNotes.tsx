import { useContext } from "react";
import { OutagesContext } from "../state/outages.ts";
import type { Point } from "./contracts.ts";
import { houseNotices } from "./outage-text.ts";
import "./outage-notes.css";

/** The company's own outages at one house, apart from the schedule. Nothing when there are none. */
export function OutageNotes({ isHere, now }: { isHere(point: Point): boolean; now: Date }) {
  const lines = houseNotices(useContext(OutagesContext), isHere, now);
  if (!lines.length) return null;
  return (
    <div className="outage-notes">
      {lines.map((line) => (
        <div key={`${line.company}/${line.id}`} className={line.now ? "outage-note outage-note-now" : "outage-note"}>{line.text}</div>
      ))}
      <div className="outage-note-source">
        За даними {[...new Set(lines.map((line) => line.company))].join(", ")}
      </div>
    </div>
  );
}
