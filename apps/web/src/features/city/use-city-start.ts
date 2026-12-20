// Runs what the start still has to do after the first screen: the background check of an
// automatic city, the soft ask of a first open, or the picker. State for the ask.
import { cityForPoint } from "@svitlomap/shared";
import { useCallback, useEffect, useState } from "react";
import { getCity } from "../../city-data/current-city.ts";
import { activeCitiesNow } from "../../city-data/test-city.ts";
import { openCityPicker } from "../../state/city-picker.ts";
import { closeCityToast, useCityToast } from "../../state/city-toast.ts";
import { autoCity, chooseCity, noteLocationRefused, noteManual } from "./city-actions.ts";
import { takeNext } from "./city-boot.ts";
import { requestFix } from "./find-city.ts";
import { openCityAt } from "./follow-point.ts";
import { CHECK_LIMIT_MS } from "./start-city.ts";

const ASK_LIMIT_MS = 15_000;

export function useCityStart() {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useCityToast();

  useEffect(() => {
    const next = takeNext();
    if (next === "ask") setAsking(true);
    else if (next === "picker") openCityPicker();
    else if (next === "check") void check();
  }, []);

  const yes = useCallback(async () => {
    setBusy(true);
    const fix = await requestFix(ASK_LIMIT_MS);
    setBusy(false);
    setAsking(false);
    if (!fix.ok) noteLocationRefused();
    const found = fix.ok ? cityForPoint(fix.point, activeCitiesNow()) : null;
    if (found) autoCity(found.id);
    else openCityPicker();
  }, []);

  const manual = useCallback(() => {
    setAsking(false);
    noteManual();
    openCityPicker();
  }, []);

  const undo = useCallback(() => {
    if (toast) chooseCity(toast.from.id); // a hand choice from here on
    closeCityToast();
  }, [toast]);

  return { asking, busy, yes, manual, toast, undo, closeToast: closeCityToast };
}

/** The background check: slow or failed changes nothing and says nothing. */
async function check(): Promise<void> {
  const from = getCity();
  const fix = await requestFix(CHECK_LIMIT_MS);
  if (!fix.ok) return fix.denied ? noteLocationRefused() : undefined;
  if (getCity() !== from) return; // the person chose meanwhile
  openCityAt(fix.point, false);
}
