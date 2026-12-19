import { citiesByDistance, cityForPoint } from "@svitlomap/shared";
import { useState } from "react";
import { activeCitiesNow } from "../../city-data/test-city.ts";
import { useCurrentCity } from "../../city-data/use-current-city.ts";
import { closeCityPicker } from "../../state/city-picker.ts";
import { readPosition } from "../../state/last-position.ts";
import { autoCity, chooseCity, noteLocationRefused } from "./city-actions.ts";
import { requestFix } from "./find-city.ts";
import "./city.css";

const AUTO_LIMIT_MS = 15_000;

/** The cities as a bottom sheet: big names, «Визначати автоматично» on top. */
export function CityPicker() {
  const current = useCurrentCity();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const saved = readPosition();
  const cities = citiesByDistance(saved, activeCitiesNow());

  const pick = (id: string) => {
    chooseCity(id);
    closeCityPicker();
  };

  const detect = async () => {
    setBusy(true);
    setNote(null);
    const fix = await requestFix(AUTO_LIMIT_MS);
    setBusy(false);
    if (!fix.ok) {
      noteLocationRefused();
      return setNote(fix.denied
        ? "Доступ до місцезнаходження заборонено. Оберіть місто зі списку."
        : "Не вдалося визначити місто. Оберіть його зі списку.");
    }
    const found = cityForPoint(fix.point, activeCitiesNow());
    if (!found) return setNote("Ви поза містами, які є в застосунку. Оберіть місто зі списку.");
    autoCity(found.id);
    closeCityPicker();
  };

  return (
    <>
      <div className="sheet-backdrop" onClick={closeCityPicker} aria-hidden="true" />
      <section className="sheet city-picker" aria-label="Оберіть місто">
        <header className="sheet-header">
          <h2>Оберіть місто</h2>
          <button onClick={closeCityPicker}>Закрити</button>
        </header>
        <div className="sheet-body">
          <button className="city-auto" disabled={busy} onClick={() => void detect()}>
            {busy ? "Визначаємо…" : "Визначати автоматично"}
          </button>
          {note && <p role="alert">{note}</p>}
          <ul className="city-list">
            {cities.map((city) => (
              <li key={city.id}>
                <button
                  className="city-name" aria-current={city.id === current}
                  onClick={() => pick(city.id)}
                >
                  {city.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
