// Body of the building popup: status (schedule or reports), report buttons, «Шукати звідси».
import type { ReportFeed } from "@svitlomap/shared";
import { useMemo } from "react";
import type { Groups, Point, SendReport } from "../../app/contracts.ts";
import { DayList } from "../../app/DayList.tsx";
import { OldHoursTag } from "../../app/OldHoursTag.tsx";
import { atPoint } from "../../app/outage-text.ts";
import { OutageNotes } from "../../app/OutageNotes.tsx";
import { ReportButtons } from "../../app/ReportButtons.tsx";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { queueWords } from "../../city-data/queue-words.ts";
import { buildingRows } from "./building-status.ts";
import { type TappedBuilding, buildingTarget } from "./building-target.ts";

export interface BuildingPopupProps {
  building: TappedBuilding;
  groups: Groups;
  hoursDate?: string | null;
  feed: ReportFeed;
  now: Date;
  onReport: SendReport;
  onSearchFrom(point: Point): void;
}

const unknownRule = () =>
  `${queueWords().short} цього будинку невідома. Колір зміниться, коли щонайменше 5 людей за пів години ` +
  "повідомлять те саме.";

export function BuildingPopup(props: BuildingPopupProps) {
  const { building, groups, hoursDate, feed, now, onReport, onSearchFrom } = props;
  const words = queueWords();
  const rows = useMemo(() => buildingRows(building, groups, feed, now), [building, groups, feed, now]);

  return (
    <div className="place-popup building-popup">
      <strong className="place-popup-name">Будинок</strong>
      <OutageNotes isHere={building.covers ?? atPoint(building)} now={now} />
      <OldHoursTag date={hoursDate} />
      {rows.map((row) => {
        const outages = row.subqueue ? groups?.[row.subqueue] ?? null : null;
        // The list says the same as a schedule status, so the status line is for the rest.
        const confirmed = row.state.verdict.kind === "confirmed";
        return (
          <div key={row.subqueue ?? "none"} className="building-popup-row">
            {outages && !confirmed ? (
              <div>{words.short} {words.label(row.subqueue!)}</div>
            ) : (
              <div className="place-popup-status">
                <span className="dot" style={{ background: STATUS_COLORS[row.state.status] }} />
                <span>{row.subqueue && <>{words.short} {words.label(row.subqueue)}: </>}{row.label}</span>
              </div>
            )}
            {row.note && <div className="place-popup-reason">{row.note}</div>}
            {outages && confirmed && <div className="place-popup-reason">За графіком:</div>}
            {outages && <DayList outages={outages} now={now} />}
            {row.countdown && <div>{row.countdown}</div>}
          </div>
        );
      })}
      {!building.subqueues.length && <div className="place-popup-reason">{unknownRule()}</div>}
      <ReportButtons
        spot={`building:${building.id}`}
        question="Що зараз у цьому будинку?" onText="є світло" offText="немає"
        onSend={(value) => onReport(value, buildingTarget(building))}
      />
      <button
        className="building-popup-search"
        onClick={() => onSearchFrom({ lat: building.lat, lon: building.lon })}
      >
        Шукати звідси
      </button>
    </div>
  );
}
