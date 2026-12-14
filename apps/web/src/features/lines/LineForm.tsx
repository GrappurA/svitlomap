import { type Subqueue, SUBQUEUES } from "@svitlomap/shared";
import { useState } from "react";
import type { LineDraft } from "../../app/contracts.ts";
import { MAX_NAME, type SavedLine } from "./line-model.ts";

const SUGGESTIONS = ["Дім", "Робота"];

/** With a draft only a name is asked; without one the subqueue is chosen by hand. */
export function LineForm(props: {
  draft: LineDraft | null;
  onAdd(line: Omit<SavedLine, "id">): void;
  onCancel(): void;
}) {
  const { draft } = props;
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState<Subqueue | "">("");
  const subqueues = draft?.subqueues ?? (chosen ? [chosen] : []);
  const ready = name.trim() !== "" && subqueues.length > 0;

  return (
    <form
      className="line-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        const label = draft?.label ?? `Підчерга ${chosen}`;
        props.onAdd({ name, subqueues, label, point: draft?.point ?? null });
        setName("");
        setChosen("");
      }}
    >
      <h3>{draft ? "Зберегти лінію" : "Додати лінію"}</h3>
      {draft && <p>{draft.label} (підчерга {draft.subqueues.join(", ")})</p>}
      <label className="line-field">
        Назва
        <input
          value={name} maxLength={MAX_NAME} placeholder="Дім, Робота…"
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <div className="line-buttons">
        {SUGGESTIONS.map((value) => (
          <button type="button" key={value} onClick={() => setName(value)}>{value}</button>
        ))}
      </div>
      {!draft && (
        <label className="line-field">
          Підчерга
          <select value={chosen} onChange={(e) => setChosen(e.target.value as Subqueue | "")}>
            <option value="">Оберіть підчергу</option>
            {SUBQUEUES.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      )}
      <div className="line-buttons">
        <button type="submit" className="primary" disabled={!ready}>Зберегти</button>
        {draft && <button type="button" onClick={props.onCancel}>Скасувати</button>}
      </div>
    </form>
  );
}
