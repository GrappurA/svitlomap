// Pure texts and values built from a street, an address answer and today's outages.
import type { AddressAnswer, Outage, Street, StreetType } from "@svitlomap/shared";
import type { LineDraft } from "../../app/contracts.ts";

const SHORT_TYPES: Partial<Record<StreetType, string>> = {
  "вулиця": "вул", "проспект": "просп", "площа": "пл", "провулок": "пров", "бульвар": "бульв",
};

/** The name without its own type: «Свободи. просп.» → «Свободи», «Алеї пров. 1-й» → «Алеї 1-й». */
function nameWithoutType({ name, type }: Street): string {
  const short = SHORT_TYPES[type];
  const word = `${type}(?![\\p{L}\\p{N}-])${short ? `|${short}\\.` : ""}`;
  const typeWord = new RegExp(`(?<![\\p{L}\\p{N}'’ʼ-])(?:${word})`, "giu");
  if (!typeWord.test(name)) return name;
  const rest = name.replace(typeWord, " ").replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").replace(/ (?=[,)])/g, "").trim()
    .replace(/(?<=\p{Lu}[\p{L}'’ʼ-]+)\.$/u, "");   // «Ринок.», but not «П.» or «ген.»
  return /[\p{L}\p{N}]/u.test(rest) ? rest : name;
}

/** The type once, then the name. Addresses saved earlier keep the text they were saved with. */
export function streetTitle(street: Street): string {
  return `${street.type} ${nameWithoutType(street)}`;
}

export function addressLabel(street: Street, house: string): string {
  return `${streetTitle(street)}, ${house}`;
}

export function answerPoint({ lat, lon }: AddressAnswer): { lat: number; lon: number } | null {
  return typeof lat === "number" && typeof lon === "number" &&
    Number.isFinite(lat) && Number.isFinite(lon)
    ? { lat, lon }
    : null;
}

/** An answer as an address to save; null when its підчерга is not known. */
export function answerDraft(answer: AddressAnswer): LineDraft | null {
  const { street, house } = answer;
  if (!answer.subqueues.length) return null;
  return {
    subqueues: answer.subqueues.map((item) => item.subqueue),
    label: addressLabel(street, house), point: answerPoint(answer), asked: { street, house },
  };
}

export function outagesText(outages: Outage[] | null): string {
  if (outages === null) return "графік на сьогодні невідомий";
  if (!outages.length) return "сьогодні без відключень";
  const times = outages.map(({ from, to }) => `${from}–${to}`).sort();
  return `відключення сьогодні: ${times.join(", ")}`;
}
