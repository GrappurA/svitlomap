import type { SearchStreet } from "@svitlomap/shared";
import { type FormEvent, useRef, useState } from "react";
import type { AddressSearchProps } from "../../app/contracts.ts";
import { useStaticJson } from "../../state/use-static-json.ts";
import { type Lookup, lookUpAddress } from "./address-api.ts";
import { addressLabel, streetTitle } from "./address-text.ts";
import { AddressResult } from "./AddressResult.tsx";
import { HouseField } from "./HouseField.tsx";
import { ManualSubqueue } from "./ManualSubqueue.tsx";
import { StreetPicker } from "./StreetPicker.tsx";
import "./search.css";

const MESSAGES: Record<Exclude<Lookup["kind"], "found">, string> = {
  missing: "Цієї адреси немає в списку ЛОЕ. Перевірте номер або оберіть підчергу вручну нижче.",
  invalid: "Перевірте номер будинку.",
  busy: "Забагато запитів, спробуйте за хвилину.",
  offline: "Для пошуку адреси потрібен інтернет. Підчергу можна обрати вручну.",
  failed: "Не вдалося отримати відповідь. Спробуйте ще раз або оберіть підчергу вручну.",
};

export function AddressSearch(props: AddressSearchProps) {
  const { onSave, onClose } = props;
  const streets = useStaticJson<SearchStreet[]>("/data/streets.json");
  const [street, setStreet] = useState<SearchStreet | null>(null);
  const [house, setHouse] = useState("");
  const [result, setResult] = useState<Lookup | null>(null);
  const [busy, setBusy] = useState(false);
  const request = useRef(0); // only the answer to the latest question is shown

  const reset = () => {
    request.current += 1;
    setResult(null);
    setBusy(false);
  };

  const lookUp = async (text: string) => {
    if (!street || !text.trim()) return;
    reset();
    const id = request.current;
    setBusy(true);
    const next = await lookUpAddress(street.id, text.trim());
    if (id !== request.current) return;
    setResult(next);
    setBusy(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void lookUp(house);
  };

  const pick = (picked: string) => {
    setHouse(picked);
    void lookUp(picked);
  };

  const typed = street && house.trim() ? addressLabel(street, house.trim()) : null;

  return (
    <>
    {/* Covers the map, so a tap outside the panel only closes it. */}
    <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
    <section className="sheet" aria-label="Пошук адреси">
      <header className="sheet-header">
        <h2>Адреса</h2>
        <button onClick={onClose}>Закрити</button>
      </header>
      <div className="sheet-body">
        {!street && streets.data && <StreetPicker streets={streets.data} onPick={setStreet} />}
        {!street && !streets.data && (
          <p>{streets.failed ? "Не вдалося завантажити список вулиць." : "Завантаження…"}</p>
        )}
        {street && (
          <form onSubmit={submit}>
            <div className="search-chosen">
              <strong>{streetTitle(street)}</strong>
              <button type="button" onClick={() => { setStreet(null); setHouse(""); reset(); }}>
                Інша вулиця
              </button>
            </div>
            <HouseField
              streetId={street.id} value={house} onPick={pick}
              onChange={(value) => { setHouse(value); reset(); }}
            />
            <button type="submit" disabled={busy || !house.trim()}>
              {busy ? "Шукаємо…" : "Знайти"}
            </button>
          </form>
        )}
        {result?.kind === "found" && <AddressResult {...props} answer={result.answer} />}
        {result && result.kind !== "found" && <p role="alert">{MESSAGES[result.kind]}</p>}
        {result?.kind !== "found" && <ManualSubqueue label={typed} onSave={onSave} />}
      </div>
    </section>
    </>
  );
}
