import { useMemo } from "react";
import type { NearestSheetProps } from "../../app/contracts.ts";
import { OldHoursTag } from "../../app/OldHoursTag.tsx";
import { rankNearest } from "./nearest.ts";
import { PlaceItem } from "./PlaceItem.tsx";
import { oldPointText } from "./start-point.ts";
import { useFollow } from "./use-follow.ts";
import { LOCATION_MESSAGES, useLocation } from "./use-location.ts";
import "./places.css";

export function NearestSheet(props: NearestSheetProps) {
  const { places, groups, hoursDate, feed, now, origin, onOrigin } = props;
  const { onFollow, onShow, onAddPlace, onHelp, onClose } = props;
  const { busy, problem, old, located, request } = useLocation(origin, onOrigin);
  useFollow(located, origin, onFollow);
  // An older saved point fills the list while a fresh one is asked for.
  const from = origin ?? old?.point ?? null;
  const nearest = useMemo(
    () => (from ? rankNearest(places, from, groups, feed, now) : []),
    [places, groups, feed, now, from],
  );

  return (
    <>
    {/* Covers the map, so a tap outside the panel only closes it. */}
    <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
    <section className="sheet" aria-label="Де зарядитись">
      <header className="sheet-header">
        <h2>Де зарядитись</h2>
        <button onClick={onClose}>Закрити</button>
      </header>
      <div className="sheet-body">
        <OldHoursTag date={hoursDate} wide />
        <button className="primary place-locate" onClick={request} disabled={busy}>
          {busy ? "Визначаємо…" : "Моє місцезнаходження"}
        </button>
        <p className="place-note place-ask">
          Телефон може спитати дозвіл — оберіть «Дозволити».{" "}
          <button className="link-button" onClick={onHelp}>Чому знову питає?</button>
        </p>
        <button className="place-add" onClick={onAddPlace}>+ Додати місце</button>
        {problem && (
          <p role="alert">
            {LOCATION_MESSAGES[problem]}{" "}
            {(problem === "denied" || problem === "failed") && (
              <button className="link-button" onClick={onHelp}>Як дозволити</button>
            )}
          </p>
        )}
        {!origin && old && <p className="place-old">{oldPointText(old.minutes, busy)}</p>}
        {!from && (
          <p>
            Щоб побачити найближчі місця, дозвольте визначити місцезнаходження, знайдіть свою
            адресу (кнопка «Вулиця, будинок») або закрийте це вікно, натисніть і утримуйте потрібне
            місце на карті.
          </p>
        )}
        {from && !places.length && <p>Список місць ще завантажується або недоступний.</p>}
        {from && places.length > 0 && !nearest.length && <p>Зараз усі відомі місця зачинені або без робочих розеток.</p>}
        {nearest.length > 0 && (
          <>
            <p className="place-note">
              Відстань по прямій. Приховано зачинені зараз місця й ті, де не працюють розетки.
            </p>
            <ul className="place-list">
              {nearest.map((item) => (
                <PlaceItem key={item.place.id} item={item} now={now} onShow={onShow} />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
    </>
  );
}
