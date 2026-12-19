// Adding a place: first a tap on the map, then its name and category. Another tap moves the point.
import { cleanPlaceName, inServiceArea, PLACE_CATEGORIES, type PlaceCategory } from "@svitlomap/shared";
import { type FormEvent, useState } from "react";
import type { AddPlaceSheetProps } from "../../app/contracts.ts";
import { CATEGORY_NAMES } from "../../app/place-labels.ts";
import {
  ADD_PLACE_MESSAGES, ADDED, BAD_NAME, outsideArea,
} from "./add-place-text.ts";
import "./add-place.css";

export function AddPlaceSheet(props: AddPlaceSheetProps) {
  const { point, done, add, onAdded, onClose } = props;
  const [name, setName] = useState("");
  const [category, setCategory] = useState<PlaceCategory>("cafe");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const outside = point !== null && !inServiceArea(point);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!point || busy) return;
    const clean = cleanPlaceName(name);
    if (!clean) return setProblem(BAD_NAME);
    setBusy(true);
    setProblem(null);
    const outcome = await add({ name: clean, category, lat: point.lat, lon: point.lon });
    setBusy(false);
    if (outcome.ok) onAdded(outcome.place);
    else setProblem(ADD_PLACE_MESSAGES[outcome.problem]);
  };

  return (
    <section className="sheet" aria-label="Додати місце">
      <header className="sheet-header">
        <h2>Нове місце</h2>
        <button onClick={onClose}>{done ? "Готово" : "Скасувати"}</button>
      </header>
      <div className="sheet-body">
        {done && <p role="status">{ADDED}</p>}
        {!done && !point && <p>Торкніться на карті там, де це місце.</p>}
        {!done && point && (
          <form className="add-place" onSubmit={submit}>
            <p className="add-place-note">Точку вибрано. Торкніться карти, щоб її змінити.</p>
            <input
              aria-label="Назва" placeholder="Назва місця" value={name} required
              maxLength={120} autoComplete="off"
              onChange={(event) => { setName(event.target.value); setProblem(null); }}
            />
            <select
              aria-label="Категорія" value={category}
              onChange={(event) => setCategory(event.target.value as PlaceCategory)}
            >
              {PLACE_CATEGORIES.map((item) => (
                <option key={item} value={item}>{CATEGORY_NAMES[item]}</option>
              ))}
            </select>
            <button className="primary" disabled={busy || outside || !name.trim()}>
              {busy ? "Надсилаємо…" : "Додати місце"}
            </button>
            {(outside || problem) && (
              <p className="add-place-problem" role="alert">{outside ? outsideArea() : problem}</p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
