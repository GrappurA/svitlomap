import { type Subqueue, SUBQUEUES } from "@svitlomap/shared";
import { useState } from "react";
import type { AskedAddress, LineDraft } from "../../app/contracts.ts";

/** Saving a subqueue chosen by hand, for addresses the lookup cannot answer. */
export function ManualSubqueue(props: {
  label: string | null; asked: AskedAddress | null; onSave(draft: LineDraft): void;
}) {
  const [subqueue, setSubqueue] = useState<Subqueue | "">("");
  return (
    <form
      className="search-manual"
      onSubmit={(event) => {
        event.preventDefault();
        if (!subqueue) return;
        props.onSave({
          subqueues: [subqueue], label: props.label ?? `Підчерга ${subqueue}`, point: null,
          asked: props.asked,
        });
      }}
    >
      <label className="search-field">
        Підчерга вручну
        <select value={subqueue} onChange={(e) => setSubqueue(e.target.value as Subqueue | "")}>
          <option value="">Оберіть підчергу</option>
          {SUBQUEUES.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      <button type="submit" disabled={!subqueue}>Далі</button>
    </form>
  );
}
