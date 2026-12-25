import { type Subqueue, SUBQUEUES } from "@svitlomap/shared";
import { useState } from "react";
import type { AskedAddress, LineDraft } from "../../app/contracts.ts";
import { queueWords } from "../../city-data/queue-words.ts";

/** Saving a subqueue chosen by hand, for addresses the lookup cannot answer. */
export function ManualSubqueue(props: {
  label: string | null; asked: AskedAddress | null; onSave(draft: LineDraft): void;
}) {
  const [subqueue, setSubqueue] = useState<Subqueue | "">("");
  const words = queueWords();
  return (
    <form
      className="search-manual"
      onSubmit={(event) => {
        event.preventDefault();
        if (!subqueue) return;
        props.onSave({
          subqueues: [subqueue], label: props.label ?? `${words.title} ${words.label(subqueue)}`, point: null,
          asked: props.asked,
        });
      }}
    >
      <label className="search-field">
        {words.title} вручну
        <select value={subqueue} onChange={(e) => setSubqueue(e.target.value as Subqueue | "")}>
          <option value="">Оберіть {words.one4}</option>
          {SUBQUEUES.map((value) => <option key={value} value={value}>{words.label(value)}</option>)}
        </select>
      </label>
      <button type="submit" disabled={!subqueue}>Далі</button>
    </form>
  );
}
