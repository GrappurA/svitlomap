// Street, then house number, then «Знайти». Choosing the підчерга by hand shows only when the
// lookup cannot answer. Used by address search and by adding an address to «Мої місця».
import type { SearchStreet } from "@svitlomap/shared";
import { type ReactNode, useState } from "react";
import type { LineDraft } from "../../app/contracts.ts";
import { useStaticJson } from "../../state/use-static-json.ts";
import type { Lookup } from "./address-api.ts";
import { addressLabel, streetTitle } from "./address-text.ts";
import { HouseField } from "./HouseField.tsx";
import { lookupMessage, needsManual } from "./lookup-rules.ts";
import { ManualSubqueue } from "./ManualSubqueue.tsx";
import { StreetPicker } from "./StreetPicker.tsx";
import type { AddressLookup } from "./use-address-lookup.ts";
import "./search.css";

export function AddressPicker(props: {
  lookup: AddressLookup;
  onAnswer?(answer: Lookup): void;
  onManual(draft: LineDraft): void;
  children?: ReactNode;                // the answer, shown under the fields
}) {
  const { lookup, onAnswer, onManual } = props;
  const { street, house, result, busy, asked } = lookup;
  const streets = useStaticJson<SearchStreet[]>("/data/streets.json");
  const [streetUnknown, setStreetUnknown] = useState(false);

  const find = async (text: string) => {
    // Closes the keyboard, so the answer is not hidden behind it.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const answer = await lookup.ask(text);
    if (answer) onAnswer?.(answer);
  };

  const manual = needsManual({
    streetsFailed: !street && !streets.data && Boolean(streets.failed),
    streetUnknown: !street && streetUnknown,
    result,
  });
  const message = lookupMessage(result);

  return (
    <>
      {!street && streets.data && (
        <StreetPicker
          streets={streets.data} onUnknown={setStreetUnknown} onPick={lookup.chooseStreet}
        />
      )}
      {!street && !streets.data && (
        <p>{streets.failed ? "Не вдалося завантажити список вулиць." : "Завантаження…"}</p>
      )}
      {street && (
        <form onSubmit={(event) => { event.preventDefault(); void find(house); }}>
          <div className="search-chosen">
            <strong>{streetTitle(street)}</strong>
            <button type="button" onClick={() => lookup.chooseStreet(null)}>Інша вулиця</button>
          </div>
          <HouseField
            streetId={street.id} value={house} suggest={!busy && !result} onChange={lookup.typeHouse}
            onPick={(picked) => { lookup.typeHouse(picked); void find(picked); }}
          >
            <button type="submit" className="primary search-submit" disabled={busy || !house.trim()}>
              {busy ? "Шукаємо…" : "Знайти"}
            </button>
          </HouseField>
        </form>
      )}
      {message && <p role="alert">{message}</p>}
      {props.children}
      {manual && (
        <ManualSubqueue
          label={asked ? addressLabel(asked.street, asked.house) : null} asked={asked}
          onSave={onManual}
        />
      )}
    </>
  );
}
