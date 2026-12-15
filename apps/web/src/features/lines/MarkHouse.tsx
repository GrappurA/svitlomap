// The small panel under the map while the house of a saved address is being picked on it.
import type { ReactNode } from "react";
import type { Point } from "../../app/contracts.ts";
import { MARK_TEXTS } from "./mark-house.ts";
import type { HouseMarking } from "./use-mark-house.ts";
import "./mark-house.css";

export function MarkHouse(props: {
  marking: HouseMarking;
  locate: ReactNode;      // «Де я», kept over the map
  onClose(saved: Point | null): void;   // null: given up
}) {
  const { marking, locate, onClose } = props;
  const { line, mark } = marking;
  if (!line) return null;
  return (
    <section className="sheet mark-house" aria-label={MARK_TEXTS.title}>
      <div className="mark-house-locate">{locate}</div>
      <header className="sheet-header">
        <h2>{MARK_TEXTS.title}</h2>
        <button onClick={() => onClose(null)}>{MARK_TEXTS.cancel}</button>
      </header>
      <div className="sheet-body">
        <div className="line-meta">{line.name}: {line.label}</div>
        {mark.point ? (
          <>
            <p role="status">{MARK_TEXTS.ask}</p>
            <div className="line-buttons">
              <button className="primary" onClick={() => { marking.save(); onClose(mark.point); }}>
                {MARK_TEXTS.yes}
              </button>
              <button onClick={marking.again}>{MARK_TEXTS.other}</button>
            </div>
          </>
        ) : (
          <p role={mark.problem ? "alert" : undefined}>{mark.problem ?? MARK_TEXTS.hint}</p>
        )}
      </div>
    </section>
  );
}
