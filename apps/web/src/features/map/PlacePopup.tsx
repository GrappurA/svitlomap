// Body of the place popup: status, why it has its colour, hours, route, and two questions: sockets and free seats.
import type { MapPlace, ReportFeed } from "@svitlomap/shared";
import type { Groups, SendReport } from "../../app/contracts.ts";
import { CATEGORY_NAMES, USER_PLACE_MARK } from "../../app/place-labels.ts";
import { OldHoursTag } from "../../app/OldHoursTag.tsx";
import { ReportButtons } from "../../app/ReportButtons.tsx";
import { seatsNote, placeReason, placeStatusLabel } from "../../app/report-text.ts";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { routeUrl, stateOf } from "./place-info.ts";

export function PlacePopup(props: {
  place: MapPlace; groups: Groups; hoursDate?: string | null; feed: ReportFeed; now: Date; onReport: SendReport;
}) {
  const { place, groups, hoursDate, feed, now, onReport } = props;
  const state = stateOf(place, groups, feed, now);
  const reason = placeReason(state, now);
  const seats = seatsNote(state, now);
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
          {seats && <span className="place-seats"> · {seats}</span>}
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
        question="Розетки працюють?" onText="Так" offText="Ні" zone
        onSend={(value) => onReport(value, { type: "place", placeId: place.id })}
      />
      <ReportButtons
        spot={`crowd:${place.id}`} // its own vote: one answer must not hide the other question
        question="Є вільні місця?" onText="Так" offText="Ні" zone
        onSend={(value) => onReport(value, { type: "crowd", placeId: place.id })}
      />
    </div>
  );
}
