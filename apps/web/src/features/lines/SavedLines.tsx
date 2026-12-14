import type { SavedLinesProps } from "../../app/contracts.ts";
import { LineCard } from "./LineCard.tsx";
import { LineForm } from "./LineForm.tsx";
import { useLines } from "./use-lines.ts";
import "./lines.css";

export function SavedLines(props: SavedLinesProps) {
  const { groups, now, onReport, draft, onDraftDone, onClose } = props;
  const { lines, failed, add, remove } = useLines();
  const form = (
    <LineForm
      key={draft ? draft.label : "manual"} draft={draft} onCancel={onDraftDone}
      onAdd={(line) => { add(line); if (draft) onDraftDone(); }}
    />
  );

  return (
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
        {draft && form}
        {!lines.length && !draft && <p>Ще немає збережених ліній.</p>}
        <ul className="line-list">
          {lines.map((line) => (
            <LineCard
              key={line.id} line={line} groups={groups} now={now} onReport={onReport}
              onRemove={() => remove(line.id)}
            />
          ))}
        </ul>
        {!draft && form}
      </div>
    </section>
  );
}
