// Changing the open city and keeping the choice. Every way to switch goes through here.
import type { Point } from "@svitlomap/shared";
import { getCity, setCity } from "../../city-data/current-city.ts";
import { readChoice, writeChoice } from "../../state/city-choice.ts";

/** The person chose: it sticks, the start-up check stops until «Визначати автоматично». */
export function chooseCity(id: string): void {
  writeChoice({ city: id, by: "hand", locationOk: readChoice()?.locationOk ?? true });
  setCity(id);
}

/** The phone found it. */
export function autoCity(id: string): void {
  writeChoice({ city: id, by: "auto", locationOk: true });
  setCity(id);
}

/**
 * The phone was found in another city (the start-up check, «Де я»). A hand choice stays one, now of
 * the new city, so starts still do not switch by themselves. `at`: where the map goes.
 */
export function foundCity(id: string, at: Point | null): void {
  writeChoice({ city: id, by: readChoice()?.by ?? "auto", locationOk: true });
  setCity(id, at);
}

/** The location request was refused or failed: starts never ask again. */
export function noteLocationRefused(): void {
  const choice = readChoice() ?? { city: getCity(), by: "hand" as const, locationOk: false };
  writeChoice({ ...choice, locationOk: false });
}

/** Picker chosen by hand without a refusal («Обрати вручну»): remembered so starts do not ask. */
export function noteManual(): void {
  if (!readChoice()) writeChoice({ city: getCity(), by: "hand", locationOk: true });
}
