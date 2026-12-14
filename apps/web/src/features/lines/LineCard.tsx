import { placeState } from "@svitlomap/shared";
import { useState } from "react";
import type { Groups, SendReport } from "../../app/contracts.ts";
import { DayList } from "../../app/DayList.tsx";
import { ReportButtons } from "../../app/ReportButtons.tsx";
import { LINE_NOT_FOUND } from "../../app/report-text.ts";
import { returnCountdown } from "../../app/return-countdown.ts";
import { AlertSwitch, useAlerts } from "./alerts/AlertSwitch.tsx";
import type { SavedLine } from "./line-model.ts";

export function LineCard(props: {
  line: SavedLine; groups: Groups; now: Date; onReport: SendReport; onRemove(): void;
}) {
  const { line, groups, now } = props;
  const [confirming, setConfirming] = useState(false);
  const state = placeState(line.subqueues, false, groups, now);
  const countdown = returnCountdown(state, now);
  const busy = useAlerts().busy.has(line.id);

  return (
    <li className="line-card">
      <div><strong>{line.name}</strong></div>
      <div className="line-meta">{line.label}</div>
      {countdown && <div>{countdown.text}</div>}
      {line.subqueues.map((subqueue) => (
        <div key={subqueue}>
          <div className="line-meta">Підчерга {subqueue}</div>
          <DayList outages={groups?.[subqueue] ?? null} now={now} />
        </div>
      ))}
      <AlertSwitch line={line} />
      <ReportButtons
        spot={`line:${line.id}`}
        question="Ви зараз там? Що зі світлом?" onText="є світло" offText="немає"
        notFound={LINE_NOT_FOUND}
        onSend={(value) => props.onReport(value, { type: "line", subqueues: line.subqueues })}
      />
      <div className="line-buttons">
        {confirming ? (
          <>
            <button disabled={busy} onClick={() => { setConfirming(false); props.onRemove(); }}>
              Так, видалити
            </button>
            <button onClick={() => setConfirming(false)}>Ні</button>
          </>
        ) : (
          <button disabled={busy} onClick={() => setConfirming(true)}>Видалити</button>
        )}
      </div>
    </li>
  );
}
