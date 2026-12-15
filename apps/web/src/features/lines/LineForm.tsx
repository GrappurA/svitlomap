import { useState } from "react";
import type { LineDraft } from "../../app/contracts.ts";
import { draftSummary, MAX_NAME, type SavedLine } from "./line-model.ts";

const SUGGESTIONS = ["Дім", "Робота"];

/** The last step of saving an address: it is known, only a name is asked. */
export function LineForm(props: {
  draft: LineDraft;
  onAdd(line: Omit<SavedLine, "id">): void;
  onChange(): void;                // pick another address
  onCancel(): void;
}) {
  const { draft } = props;
  const [name, setName] = useState("");
  const ready = name.trim() !== "";

  return (
    <form
      className="line-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        const { subqueues, label, point } = draft;
        props.onAdd({ name, subqueues, label, point });
      }}
    >
      <h3>Зберегти адресу</h3>
      <div className="line-chosen">
        <span>{draftSummary(draft)}</span>
        <button type="button" onClick={props.onChange}>Змінити</button>
      </div>
      <label className="line-field">
        Назва
        <input
          value={name} maxLength={MAX_NAME} placeholder="Дім, Робота…" autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <div className="line-buttons">
        {SUGGESTIONS.map((value) => (
          <button
            type="button" key={value} aria-pressed={name === value} onClick={() => setName(value)}
          >
            {value}
          </button>
        ))}
      </div>
      <div className="line-buttons">
        <button type="submit" className="primary" disabled={!ready}>Зберегти</button>
        <button type="button" onClick={props.onCancel}>Скасувати</button>
      </div>
    </form>
  );
}
