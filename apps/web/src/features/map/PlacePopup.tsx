// Body of the place popup: status, why it has its colour, hours, route and socket reports.
import type { MapPlace, ReportFeed } from "@svitlomap/shared";
import type { Groups, SendReport } from "../../app/contracts.ts";
import { CrowdButton } from "../../app/CrowdButton.tsx";
import { CATEGORY_NAMES, USER_PLACE_MARK } from "../../app/place-labels.ts";
import { OldHoursTag } from "../../app/OldHoursTag.tsx";
import { ReportButtons } from "../../app/ReportButtons.tsx";
import { fullNote, placeReason, placeStatusLabel } from "../../app/report-text.ts";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { routeUrl, stateOf } from "./place-info.ts";

export function PlacePopup(props: {
  place: MapPlace; groups: Groups; hoursDate?: string | null; feed: ReportFeed; now: Date; onReport: SendReport;
}) {
  const { place, groups, hoursDate, feed, now, onReport } = props;
  const state = stateOf(place, groups, feed, now);
  const reason = placeReason(state, now);
  const full = fullNote(state, now);
  return (
    <div className="place-popup">
      <strong className="place-popup-name">{place.name}</strong>
      <div className="place-popup-category">
        {CATEGORY_NAMES[place.category] ?? place.category}
        {place.source === "user" && ` · ${USER_PLACE_MARK}`}
      </div>
      <div className="place-popup-status">
        <span className="dot" style={{ background: STATUS_COLORS[state.status] }} />
        <span>
          {placeStatusLabel(state)}
          {full && <span className="place-full"> · {full}</span>}
        </span>
      </div>
      {reason && <div className="place-popup-reason">{reason}</div>}
      <OldHoursTag date={hoursDate} />
      <div className="place-popup-hours">{place.openingHours ?? "години невідомі"}</div>
      <a
        className="place-popup-route" href={routeUrl(place.lat, place.lon)}
        target="_blank" rel="noopener noreferrer"
      >
        Маршрут
      </a>
      <ReportButtons
        spot={`place:${place.id}`}
        question="Ви тут? Повідомте:" stacked
        onText="розетки працюють" offText="розетки не працюють"
        onSend={(value) => onReport(value, { type: "place", placeId: place.id })}
      />
      <CrowdButton
        spot={`crowd:${place.id}`} full={state.full !== null}
        onSend={(value) => onReport(value, { type: "crowd", placeId: place.id })}
      />
    </div>
  );
}
