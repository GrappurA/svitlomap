import type { AskedAddress, LineDraft } from "../../app/contracts.ts";
import { answerDraft } from "./address-text.ts";
import { AddressPicker } from "./AddressPicker.tsx";
import { useAddressLookup } from "./use-address-lookup.ts";

/** Picks an address to save: hands over the draft as soon as its підчерга is known. */
export function DraftPicker(props: {
  start: AskedAddress | null; onPick(draft: LineDraft): void;
}) {
  const lookup = useAddressLookup(props.start);
  return (
    <AddressPicker
      lookup={lookup} onManual={props.onPick}
      onAnswer={(result) => {
        const draft = result.kind === "found" ? answerDraft(result.answer) : null;
        if (draft) props.onPick(draft);
      }}
    />
  );
}
