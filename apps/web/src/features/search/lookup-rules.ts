// Pure rules of an address lookup: what to say when it fails, and when choosing the підчерга
// by hand is offered. A mistyped house number only asks to check it.
import type { Lookup } from "./address-api.ts";
import { openSources } from "../../city-data/city-texts.ts";
import { queueWords } from "../../city-data/queue-words.ts";

export const LOOKUP_MESSAGES: Record<Exclude<Lookup["kind"], "found">, string> = {
  get missing() {
    return `Цієї адреси немає в списку ${openSources().addresses}. Перевірте номер або оберіть ` +
      `${queueWords().one4} вручну нижче.`;
  },
  invalid: "Перевірте номер будинку.",
  get busy() {
    return `Забагато запитів. Спробуйте за хвилину або оберіть ${queueWords().one4} вручну нижче.`;
  },
  get offline() {
    const { one4 } = queueWords();
    return `Для пошуку адреси потрібен інтернет. ${one4[0]!.toUpperCase()}${one4.slice(1)} можна обрати ` +
      "вручну нижче.";
  },
  get failed() {
    return `Не вдалося отримати відповідь. Спробуйте ще раз або оберіть ${queueWords().one4} вручну нижче.`;
  },
};

const noSubqueue = () => `Для цієї адреси ${queueWords().one} невідома. Оберіть її вручну нижче.`;

export const NO_HOUSES = "Будинків цієї вулиці ще немає в списку. Оберіть підчергу вручну нижче.";

/** noHouses: the street has no listed houses, so checking the number would not help. */
export function lookupMessage(result: Lookup | null, noHouses = false): string | null {
  if (noHouses && (!result || result.kind === "missing")) return NO_HOUSES;
  if (!result) return null;
  if (result.kind !== "found") return LOOKUP_MESSAGES[result.kind];
  return result.answer.subqueues.length ? null : noSubqueue();
}

export function needsManual(state: {
  streetsFailed: boolean;    // the street list could not be loaded
  streetUnknown: boolean;    // something is typed and no street matches it
  noHouses: boolean;         // the chosen street has no listed houses
  result: Lookup | null;
}): boolean {
  const { streetsFailed, streetUnknown, noHouses, result } = state;
  if (streetsFailed || streetUnknown || noHouses) return true;
  if (!result || result.kind === "invalid") return false;
  return result.kind !== "found" || !result.answer.subqueues.length;
}
