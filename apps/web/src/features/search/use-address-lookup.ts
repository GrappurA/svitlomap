// State of asking about one address: the street, the house number and the latest answer.
import type { Street } from "@svitlomap/shared";
import { useEffect, useRef, useState } from "react";
import type { AskedAddress } from "../../app/contracts.ts";
import { type Lookup, lookUpAddress } from "./address-api.ts";

export function useAddressLookup(start: AskedAddress | null = null) {
  const [street, setStreet] = useState<Street | null>(start?.street ?? null);
  const [house, setHouse] = useState(start?.house ?? "");
  const [result, setResult] = useState<Lookup | null>(null);
  const [busy, setBusy] = useState(false);
  const request = useRef(0); // only the answer to the latest question is shown

  // An answer that comes after the panel is closed is dropped.
  useEffect(() => () => { request.current += 1; }, []);

  const reset = () => {
    request.current += 1;
    setResult(null);
    setBusy(false);
  };

  /** The answer, or null when there was nothing to ask or a newer question replaced it. */
  const ask = async (text: string): Promise<Lookup | null> => {
    const asked = text.trim();
    if (!street || !asked) return null;
    reset();
    const id = request.current;
    setBusy(true);
    const next = await lookUpAddress(street.id, asked);
    if (id !== request.current) return null;
    setResult(next);
    setBusy(false);
    return next;
  };

  return {
    street, house, result, busy, ask,
    asked: street && house.trim() ? { street, house: house.trim() } : null,
    chooseStreet: (next: Street | null) => { setStreet(next); setHouse(""); reset(); },
    typeHouse: (next: string) => { setHouse(next); reset(); },
  };
}

export type AddressLookup = ReturnType<typeof useAddressLookup>;
