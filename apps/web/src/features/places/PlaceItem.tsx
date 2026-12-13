import type { Point } from "../../app/contracts.ts";
import { STATUS_COLORS, statusLabel } from "../../app/status-style.ts";
import { CATEGORY_NAMES, formatDistance, type NearPlace, routeUrl } from "./nearest.ts";

export function PlaceItem({ item, onShow }: { item: NearPlace; onShow(point: Point): void }) {
  const { place, meters, state, hoursUnknown } = item;
  return (
    <li className="place-item">
      <div className="place-title">
        <strong>{place.name}</strong>
        <span>{formatDistance(meters)}</span>
      </div>
      <div className="place-meta">
        {CATEGORY_NAMES[place.category]}
        {hoursUnknown && " · години невідомі"}
      </div>
      <div>
        <span className="dot" style={{ background: STATUS_COLORS[state.status] }} />
        {statusLabel(state)}
        {place.generator && " · генератор"}
      </div>
      <div className="place-buttons">
        <a className="press" href={routeUrl(place)} target="_blank" rel="noreferrer">Маршрут</a>
        <button onClick={() => onShow({ lat: place.lat, lon: place.lon })}>На карті</button>
      </div>
    </li>
  );
}
