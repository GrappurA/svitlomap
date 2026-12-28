// Streets of a city and of its villages, told apart: many names are in more than one.
import { type NameFixes, type OurStreet, streetFinder } from "../voe/street-match.ts";
import type { Finders } from "./place-rows.ts";

const VILLAGE = /\s*\(([^()]*)\)$/; // how our street names mark a village

/** `clean`: the company's way to write a street, made ready for the matching. */
export function settlementFinders(
  streets: readonly OurStreet[], cityName: string, fixes: NameFixes, clean: (name: string) => string,
): Finders {
  const groups = new Map<string, OurStreet[]>([[cityName, []]]);
  for (const street of streets) {
    const village = VILLAGE.exec(street.name)?.[1];
    const settlement = village ?? cityName;
    const held = groups.get(settlement) ?? [];
    held.push(village ? { ...street, name: street.name.replace(VILLAGE, "") } : street);
    groups.set(settlement, held);
  }
  return new Map([...groups].map(([settlement, own]) => {
    const find = streetFinder(own, fixes);
    return [settlement, (name: string) => find(clean(name))] as const;
  }));
}
