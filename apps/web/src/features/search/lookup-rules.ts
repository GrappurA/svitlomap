// Pure rules of an address lookup: what to say when it fails, and when choosing the підчерга
// by hand is offered. A mistyped house number only asks to check it.
import type { Lookup } from "./address-api.ts";
import { openSources } from "../../city-data/city-texts.ts";

export const LOOKUP_MESSAGES: Record<Exclude<Lookup["kind"], "found">, string> = {
  get missing() {
    return `Цієї адреси немає в списку ${openSources().addresses}. Перевірте номер або оберіть ` +
      "підчергу вручну нижче.";
  },
  invalid: "Перевірте номер будинку.",
  busy: "Забагато запитів. Спробуйте за хвилину або оберіть підчергу вручну нижче.",
  offline: "Для пошуку адреси потрібен інтернет. Підчергу можна обрати вручну нижче.",
  failed: "Не вдалося отримати відповідь. Спробуйте ще раз або оберіть підчергу вручну нижче.",
};

export const NO_SUBQUEUE = "Для цієї адреси підчерга невідома. Оберіть її вручну нижче.";

export function lookupMessage(result: Lookup | null): string | null {
  if (!result) return null;
  if (result.kind !== "found") return LOOKUP_MESSAGES[result.kind];
  return result.answer.subqueues.length ? null : NO_SUBQUEUE;
}

export function needsManual(state: {
  streetsFailed: boolean;    // the street list could not be loaded
  streetUnknown: boolean;    // something is typed and no street matches it
  result: Lookup | null;
}): boolean {
  const { streetsFailed, streetUnknown, result } = state;
  if (streetsFailed || streetUnknown) return true;
  if (!result || result.kind === "invalid") return false;
  return result.kind !== "found" || !result.answer.subqueues.length;
}
