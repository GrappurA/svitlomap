import { placeState } from "@svitlomap/shared";
import { useState } from "react";
import type { Groups } from "../../app/contracts.ts";
import { STATUS_COLORS, statusLabel } from "../../app/status-style.ts";
import { nextOutage, outagesText, type SavedLine } from "./line-model.ts";

export function LineCard(props: {
  line: SavedLine; groups: Groups; now: Date; onRemove(): void;
}) {
  const { line, groups, now } = props;
  const [confirming, setConfirming] = useState(false);
  const state = placeState(line.subqueues, false, groups, now);
  const next = nextOutage(line.subqueues, groups, now);

  return (
    <li className="line-card">
      <div><strong>{line.name}</strong></div>
      <div className="line-meta">{line.label}</div>
      <div>
        <span className="dot" style={{ background: STATUS_COLORS[state.status] }} />
        {statusLabel(state)}
      </div>
      {next !== "unknown" && (
        <div>
          {next
            ? `Наступне відключення: ${next.from}–${next.to}`
            : "Сьогодні нових відключень немає"}
        </div>
      )}
      {line.subqueues.map((subqueue) => (
        <div key={subqueue} className="line-meta">
          Сьогодні, підчерга {subqueue}: {outagesText(groups?.[subqueue] ?? null)}
        </div>
      ))}
      <div className="line-buttons">
        {confirming ? (
          <>
            <button onClick={props.onRemove}>Так, видалити</button>
            <button onClick={() => setConfirming(false)}>Ні</button>
          </>
        ) : (
          <button onClick={() => setConfirming(true)}>Видалити</button>
        )}
      </div>
    </li>
  );
}
