import type { SavedLinesProps } from "../../app/contracts.ts";
import { removeWithAlert } from "./alerts/alert-controller.ts";
import { DaySwitch } from "./DaySwitch.tsx";
import { LineCard } from "./LineCard.tsx";
import { LineForm } from "./LineForm.tsx";
import { useLines } from "./use-lines.ts";
import "./lines.css";

export function SavedLines(props: SavedLinesProps) {
  const { groups, tomorrow, now, onReport, draft, onDraftDone, onClose } = props;
  // «Завтра» is only shown once it is published, whatever day was asked for.
  const day = tomorrow ? props.day : "today";
  const { lines, failed, add } = useLines();
  const form = (
    <LineForm
      key={draft ? draft.label : "manual"} draft={draft} onCancel={onDraftDone}
      onAdd={(line) => { add(line); if (draft) onDraftDone(); }}
    />
  );

  return (
    <>
    {/* Covers the map, so a tap behind the panel only closes it. */}
    <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="sheet" aria-label="Мої лінії">
        <header className="sheet-header">
          <h2>Мої лінії</h2>
          <button onClick={onClose}>Закрити</button>
        </header>
        <div className="sheet-body">
          {failed && (
            <p role="alert">
              Не вдалося записати на телефон: після перезапуску зміни зникнуть.
            </p>
          )}
          <DaySwitch day={day} tomorrowReady={Boolean(tomorrow)} onDay={props.onDay} />
          {draft && form}
          {!lines.length && !draft && <p>Ще немає збережених ліній.</p>}
          <ul className="line-list">
            {lines.map((line) => (
              <LineCard
                key={line.id} line={line} groups={groups} tomorrow={tomorrow} day={day} now={now} onReport={onReport}
                onRemove={() => void removeWithAlert(line.id)}
              />
            ))}
          </ul>
          {!draft && form}
        </div>
      </section>
    </>
  );
}
