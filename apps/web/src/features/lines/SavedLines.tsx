import { citiesByDistance } from "@svitlomap/shared";
import { useState } from "react";
import type { AskedAddress, SavedLinesProps } from "../../app/contracts.ts";
import { getCity } from "../../city-data/current-city.ts";
import { activeCitiesNow } from "../../city-data/test-city.ts";
import { useCurrentCity } from "../../city-data/use-current-city.ts";
import { readPosition } from "../../state/last-position.ts";
import { removeWithAlert } from "./alerts/alert-controller.ts";
import { DaySwitch } from "./DaySwitch.tsx";
import { LineCard } from "./LineCard.tsx";
import { LineForm } from "./LineForm.tsx";
import { LineGroup } from "./LineGroup.tsx";
import { groupLines } from "./line-groups.ts";
import { lineHours } from "./line-hours.ts";
import { tomorrowReady } from "./tomorrow-ready.ts";
import type { SavedLine } from "./line-model.ts";
import { useLines } from "./use-lines.ts";
import "./lines.css";

/** The saved addresses by city; adding one takes the list's place: pick the address, then name it. */
export function SavedLines(props: SavedLinesProps & { onMark(line: SavedLine): void }) {
  const { groups, hoursDate, tomorrow, now, onReport, draft, onDraft, onClose } = props;
  const { lines, failed, add } = useLines();
  const city = useCurrentCity();
  // «Завтра» is only shown once some saved address's city has it, whatever day was asked for.
  const ready = tomorrowReady(lines, props.schedules, { groups, hoursDate, tomorrow });
  const day = ready ? props.day : "today";
  const [picking, setPicking] = useState(false);
  const [asked, setAsked] = useState<AskedAddress | null>(null); // what «Змінити» starts from

  const pick = (from: AskedAddress | null) => {
    setAsked(from);
    setPicking(true);
    onDraft(null);
  };
  const toList = () => {
    setAsked(null);
    setPicking(false);
    onDraft(null);
  };

  let body;
  if (draft) {
    body = (
      <LineForm
        draft={draft} onChange={() => pick(draft.asked)} onCancel={toList}
        onAdd={(line) => { add({ ...line, city: getCity() }); toList(); }}
      />
    );
  } else if (picking || !lines.length) {
    // With nothing saved there is no list to go back to.
    body = (
      <div className="line-form">
        <h3>Додати адресу</h3>
        {!lines.length && <p>Ще немає збережених адрес. Знайдіть свою.</p>}
        {props.pickAddress(asked, onDraft)}
        {lines.length > 0 && (
          <div className="line-buttons"><button onClick={toList}>Скасувати</button></div>
        )}
      </div>
    );
  } else {
    body = (
      <>
        <DaySwitch day={day} tomorrowReady={ready} onDay={props.onDay} />
        {groupLines(lines, city, citiesByDistance(readPosition(), activeCitiesNow())).map((group) => (
          <LineGroup key={group.id} group={group} onCity={props.onSwitchCity}>
            {group.lines.map((line) => (
              <LineCard
                key={line.id} line={line} {...lineHours(line, props.schedules, { groups, hoursDate, tomorrow })}
                day={day} now={now}
                onReport={onReport} onMark={() => props.onMark(line)}
                onRemove={() => void removeWithAlert(line.id)}
              />
            ))}
          </LineGroup>
        ))}
        <button className="primary line-add" onClick={() => pick(null)}>+ Додати адресу</button>
      </>
    );
  }

  return (
    <>
    {/* Covers the map, so a tap behind the panel only closes it. */}
    <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="sheet" aria-label="Мої місця">
        <header className="sheet-header">
          <h2>Мої місця</h2>
          <button onClick={onClose}>Закрити</button>
        </header>
        <div className="sheet-body">
          {failed && (
            <p role="alert">
              Не вдалося записати на телефон: після перезапуску зміни зникнуть.
            </p>
          )}
          {body}
        </div>
      </section>
    </>
  );
}
