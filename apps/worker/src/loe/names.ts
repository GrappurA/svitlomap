// Pure: LOE's street name to ours. Our names come from LOE's own list, so they must be equal: the
// type, the initials and every word. 1,260 of the site's 1,659 names for Львів found a street
// (2026-12-27); most of the rest are garden plots and crossings.
import type { OurStreet } from "../voe/street-match.ts";
import { keyOf } from "../voe/street-match.ts";

export const CITY_NAME = "Львів";
const VILLAGE = /\s*\(([^()]*)\)$/;

function textOf(name: string, type?: string): string {
  const { type: written, words, initials } = keyOf(name);
  return [type ?? written ?? "вулиця", ...[...initials].sort().map((letter) => `${letter}.`), ...words].join(" ");
}

/** By settlement. `villages`: ours, marked in the street's name, as in «Лісова (Оброшине)». */
export function loeFinders(streets: readonly OurStreet[], villages: readonly string[]) {
  const settlements = new Map([CITY_NAME, ...villages].map((name) => [name, new Map<string, number | null>()]));
  for (const { id, name, type } of streets) {
    const mark = VILLAGE.exec(name)?.[1];
    const village = mark !== undefined && villages.includes(mark);
    const own = settlements.get(village ? mark : CITY_NAME)!;
    const text = textOf(village ? name.replace(VILLAGE, "") : name, type);
    own.set(text, own.has(text) ? null : id); // two streets of one name: not certain
  }
  return new Map([...settlements].map(([settlement, own]) =>
    [settlement, (name: string) => own.get(textOf(name)) ?? null] as const));
}
