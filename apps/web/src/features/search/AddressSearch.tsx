import type { AddressSearchProps } from "../../app/contracts.ts";
import { AddressPicker } from "./AddressPicker.tsx";
import { AddressResult } from "./AddressResult.tsx";
import { useAddressLookup } from "./use-address-lookup.ts";

export function AddressSearch(props: AddressSearchProps) {
  const { onSave, onClose } = props;
  const lookup = useAddressLookup();

  return (
    <>
    {/* Covers the map, so a tap outside the panel only closes it. */}
    <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
    <section className="sheet" aria-label="Пошук адреси">
      <header className="sheet-header">
        <h2>Адреса</h2>
        <button onClick={onClose}>Закрити</button>
      </header>
      <div className="sheet-body">
        <AddressPicker lookup={lookup} onManual={onSave}>
          {lookup.result?.kind === "found" && (
            <AddressResult {...props} answer={lookup.result.answer} />
          )}
        </AddressPicker>
      </div>
    </section>
    </>
  );
}
