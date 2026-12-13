import { useMemo } from "react";
import type { NearestSheetProps } from "../../app/contracts.ts";
import { rankNearest } from "./nearest.ts";
import { PlaceItem } from "./PlaceItem.tsx";
import { LOCATION_MESSAGES, useLocation } from "./use-location.ts";
import "./places.css";

export function NearestSheet(props: NearestSheetProps) {
  const { places, groups, now, origin, onOrigin, onShow, onClose } = props;
  const { busy, problem, request } = useLocation(origin, onOrigin);
  const nearest = useMemo(
    () => (origin ? rankNearest(places, origin, groups, now) : []),
    [places, groups, now, origin],
  );

  return (
    <section className="sheet" aria-label="Де зарядитись">
      <header className="sheet-header">
        <h2>Де зарядитись</h2>
        <button onClick={onClose}>Закрити</button>
      </header>
      <div className="sheet-body">
        <button className="primary place-locate" onClick={request} disabled={busy}>
          {busy ? "Визначаємо…" : "Моє місцезнаходження"}
        </button>
        {problem && <p role="alert">{LOCATION_MESSAGES[problem]}</p>}
        {!origin && (
          <p>
            Щоб побачити найближчі місця, дозвольте визначити місцезнаходження, знайдіть свою
            адресу (кнопка «Вулиця і номер будинку») або закрийте це вікно й торкніться потрібного місця на карті.
          </p>
        )}
        {origin && !places.length && <p>Список місць ще завантажується або недоступний.</p>}
        {origin && places.length > 0 && !nearest.length && <p>Зараз усі відомі місця зачинені.</p>}
        {nearest.length > 0 && (
          <>
            <p className="place-note">Відстань по прямій. Зачинені зараз місця приховано.</p>
            <ul className="place-list">
              {nearest.map((item) => (
                <PlaceItem key={item.place.id} item={item} onShow={onShow} />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
