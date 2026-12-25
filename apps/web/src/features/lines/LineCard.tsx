import { linePeriods, placeState } from "@svitlomap/shared";
import { useState } from "react";
import type { Groups, SendReport } from "../../app/contracts.ts";
import { OldHoursTag } from "../../app/OldHoursTag.tsx";
import { DayList } from "../../app/DayList.tsx";
import type { LinesDay } from "../../app/open-link.ts";
import { ReportButtons } from "../../app/ReportButtons.tsx";
import { LINE_NOT_FOUND } from "../../app/report-text.ts";
import { returnCountdown } from "../../app/return-countdown.ts";
import { activeCitiesNow } from "../../city-data/test-city.ts";
import { queueWords } from "../../city-data/queue-words.ts";
import { useCurrentCity } from "../../city-data/use-current-city.ts";
import { AlertSwitch, useAlerts } from "./alerts/AlertSwitch.tsx";
import { cityTag, lineCity } from "./line-city.ts";
import type { SavedLine } from "./line-model.ts";
import { markButton } from "./mark-house.ts";
import { TOMORROW_NOT_PUBLISHED } from "./tomorrow-ready.ts";

export function LineCard(props: {
  line: SavedLine; groups: Groups; hoursDate?: string | null; tomorrow: Groups; day: LinesDay; now: Date;
  onReport: SendReport; onMark(): void; onRemove(): void; onCity(city: string): void;
}) {
  const { line, groups, now, day } = props;
  const [confirming, setConfirming] = useState(false);
  const state = placeState(line.subqueues, false, groups, now);
  const countdown = returnCountdown(state, now, linePeriods(props.tomorrow, line.subqueues));
  const busy = useAlerts().busy.has(line.id);
  const today = day === "today";
  const mark = markButton(line);
  const words = queueWords(lineCity(line));
  const tag = cityTag(line, useCurrentCity(), activeCitiesNow());

  return (
    <li className="line-card">
      <div><strong>{line.name}</strong></div>
      <div className="line-meta">{line.label}</div>
      {tag && (tag.other ? (
        <button className="line-city link-button" onClick={() => props.onCity(tag.id)}>
          {tag.name} · відкрити місто
        </button>
      ) : <div className="line-meta">{tag.name}</div>)}
      {today && <OldHoursTag date={props.hoursDate} />}
      {today && countdown && <div>{countdown.text}</div>}
      {!today && !props.tomorrow && <p className="line-meta">{TOMORROW_NOT_PUBLISHED}</p>}
      {(today || props.tomorrow) && line.subqueues.map((subqueue) => (
        <div key={subqueue}>
          <div className="line-meta">{words.title} {words.label(subqueue)}</div>
          <DayList
            outages={(today ? groups : props.tomorrow)?.[subqueue] ?? null} now={now}
            whole={!today}
          />
        </div>
      ))}
      {today && <AlertSwitch line={line} />}
      {today && mark && (
        <div className="line-buttons">
          <button disabled={busy} onClick={props.onMark}>{mark}</button>
        </div>
      )}
      {today && (
        <ReportButtons
          spot={`line:${line.id}`}
          question="Ви зараз там? Що зі світлом?" onText="є світло" offText="немає"
          notFound={LINE_NOT_FOUND}
          onSend={(value) => props.onReport(value, { type: "line", subqueues: line.subqueues })}
        />
      )}
      <div className="line-buttons">
        {confirming ? (
          <>
            <button
              className="line-delete-sure" disabled={busy}
              onClick={() => { setConfirming(false); props.onRemove(); }}
            >
              Так, видалити
            </button>
            <button onClick={() => setConfirming(false)}>Ні</button>
          </>
        ) : (
          <button className="line-delete" disabled={busy} onClick={() => setConfirming(true)}>
            <span aria-hidden="true">🗑 </span>Видалити
          </button>
        )}
      </div>
    </li>
  );
}
