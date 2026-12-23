import { type ReactNode, useEffect, useState } from "react";
import { loadHouses } from "./houses-api.ts";
import { matchHouses } from "./house-match.ts";

/**
 * House number input with the number keyboard, and the street's matching numbers to tap.
 * The submit button goes between them, so suggestions cannot push it away.
 */
export function HouseField(props: {
  streetId: number; value: string; onChange(value: string): void; onPick(house: string): void;
  suggest: boolean;    // off once an address was asked about, so the answer is not pushed down
  onNoHouses(streetId: number): void;   // the street is listed, its houses are not
  children: ReactNode;
}) {
  const { streetId, value, onChange, onPick, onNoHouses } = props;
  const [houses, setHouses] = useState<string[]>([]);
  const [letters, setLetters] = useState(false);

  useEffect(() => {
    let current = true;
    setHouses([]);
    loadHouses(streetId).then((list) => {
      if (!current || !list) return;
      setHouses(list);
      if (!list.length) onNoHouses(streetId);
    });
    return () => { current = false; };
  }, [streetId, onNoHouses]);

  const found = matchHouses(houses, value);
  const exact = found.length === 1 && found[0] === value.trim();
  return (
    <>
      <label className="search-field">
        Номер будинку
        <span className="search-house-row">
          <input
            value={value} maxLength={30} autoComplete="off" enterKeyHint="search"
            inputMode={letters ? "text" : "numeric"}
            onChange={(event) => onChange(event.target.value)}
          />
          <button type="button" onClick={() => setLetters(!letters)} aria-pressed={letters}>
            {letters ? "123" : "абв"}
          </button>
        </span>
      </label>
      {props.children}
      {props.suggest && found.length > 0 && !exact && (
        <ul className="search-houses" aria-label="Будинки на цій вулиці">
          {found.map((house) => (
            <li key={house}><button type="button" onClick={() => onPick(house)}>{house}</button></li>
          ))}
        </ul>
      )}
    </>
  );
}
