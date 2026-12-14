// Body of the building popup: status (schedule or reports), report buttons, «Шукати звідси».
import type { ReportFeed } from "@svitlomap/shared";
import { useMemo } from "react";
import type { Groups, Point, SendReport } from "../../app/contracts.ts";
import { ReportButtons } from "../../app/ReportButtons.tsx";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { buildingRows } from "./building-status.ts";
import { type TappedBuilding, buildingTarget } from "./building-target.ts";

export interface BuildingPopupProps {
  building: TappedBuilding;
  groups: Groups;
  feed: ReportFeed;
  now: Date;
  onReport: SendReport;
  onSearchFrom(point: Point): void;
}

export const UNKNOWN_RULE =
  "Черга цього будинку невідома. Колір зміниться, коли щонайменше 5 людей за пів години " +
  "повідомлять те саме.";

export function BuildingPopup(props: BuildingPopupProps) {
  const { building, groups, feed, now, onReport, onSearchFrom } = props;
  const rows = useMemo(() => buildingRows(building, groups, feed, now), [building, groups, feed, now]);

  return (
    <div className="place-popup building-popup">
      <strong className="place-popup-name">Будинок</strong>
      {rows.map((row) => (
        <div key={row.subqueue ?? "none"} className="building-popup-row">
          <div className="place-popup-status">
            <span className="dot" style={{ background: STATUS_COLORS[row.state.status] }} />
            <span>{row.subqueue && <>Черга {row.subqueue}: </>}{row.label}</span>
          </div>
          {row.note && <div className="place-popup-reason">{row.note}</div>}
        </div>
      ))}
      {!building.subqueues.length && <div className="place-popup-reason">{UNKNOWN_RULE}</div>}
      <ReportButtons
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
