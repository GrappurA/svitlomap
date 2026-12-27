import type { Point } from "../../app/contracts.ts";
import { CATEGORY_NAMES, USER_PLACE_MARK } from "../../app/place-labels.ts";
import { seatsNote, placeReason, placeStatusLabel } from "../../app/report-text.ts";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { formatDistance, type NearPlace, routeUrl } from "./nearest.ts";
import "../../app/report-buttons.css";

export function PlaceItem(props: { item: NearPlace; now: Date; onShow(point: Point): void }) {
  const { item, now, onShow } = props;
  const { place, meters, state, hoursUnknown } = item;
  const reason = placeReason(state, now);
  const seats = seatsNote(state, now);
  return (
    <li className="place-item">
      <div className="place-title">
        <strong>{place.name}</strong>
        <span>{formatDistance(meters)}</span>
      </div>
      <div className="place-meta">
        {CATEGORY_NAMES[place.category]}
        {place.source === "user" && ` · ${USER_PLACE_MARK}`}
        {hoursUnknown && " · години невідомі"}
      </div>
      <div>
        <span className="dot" style={{ background: STATUS_COLORS[state.status] }} />
        {placeStatusLabel(state)}
        {place.generator && " · генератор"}
        {seats && <span className="place-seats"> · {seats}</span>}
      </div>
      {reason && <div className="place-meta">{reason}</div>}
      <div className="place-buttons">
        <a className="press" href={routeUrl(place)} target="_blank" rel="noreferrer">Маршрут</a>
        <button onClick={() => onShow({ lat: place.lat, lon: place.lon })}>На карті</button>
      </div>
    </li>
  );
}
