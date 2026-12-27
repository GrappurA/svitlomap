import { matchStreets, type SearchStreet, typedHouse } from "@svitlomap/shared";
import { useEffect, useState } from "react";
import { queueWords } from "../../city-data/queue-words.ts";
import { streetTitle } from "./address-text.ts";

export function StreetPicker(props: {
  streets: SearchStreet[];
  onPick(street: SearchStreet, house: string): void;   // house: typed after the street, or ""
  onUnknown(unknown: boolean): void;   // something is typed and no street matches
}) {
  const [query, setQuery] = useState("");
  const found = matchStreets(props.streets, query);
  const unknown = query.trim() !== "" && !found.length;
  const { onUnknown } = props;
  useEffect(() => onUnknown(unknown), [unknown, onUnknown]);
  return (
    <>
      <label className="search-field">
        Вулиця
        <input
          type="search" value={query} placeholder="Почніть вводити назву" autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {unknown && <p>Такої вулиці не знайдено. Перевірте назву або оберіть {queueWords().one4} вручну.</p>}
      <ul className="search-streets">
        {found.map((street) => (
          <li key={street.id}>
            <button type="button" onClick={() => props.onPick(street, typedHouse(query, street.name))}>
              {streetTitle(street)}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
