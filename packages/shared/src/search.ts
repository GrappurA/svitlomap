// Pure street search over streets.json. streetKey alone is not enough: it compares whole addresses
// and drops the street type, but people type it, often only its start.
import { streetKey } from "./address-key.ts";
import type { StreetType } from "./types.ts";

const MAX_QUERY_LENGTH = 100;
const MAX_QUERY_WORDS = 6;
const MIN_IGNORED_TYPE_LENGTH = 3;

/** How a type is typed or shown. Any start of these counts. */
const TYPE_SPELLINGS: Record<StreetType, readonly string[]> = {
  "вулиця": ["вулиця"], "проспект": ["проспект", "пр-т"], "площа": ["площа"],
  "провулок": ["провулок"], "бульвар": ["бульвар", "б-р"], "узвіз": ["узвіз"],
  "шосе": ["шосе"], "тупик": ["тупик"], "алея": ["алея"], "дорога": ["дорога"],
  "проїзд": ["проїзд"],
};
const ALL_SPELLINGS = Object.values(TYPE_SPELLINGS).flat();

/**
 * Words to look for. Single letters are initials («Т.»), unless nothing else is typed: then the
 * last one. Single digits go too: «1» of «Зіркова 1 (…)» is not in the street's search text.
 */
export function searchWords(query: string): string[] {
  const text = query.slice(0, MAX_QUERY_LENGTH).toLowerCase().replace(/[’ʼ‘`]/g, "'");
  const all = text.match(/[\p{L}\p{N}_'-]+/gu) ?? [];
  const words = all.filter((word) => word.length > 1);
  if (words.length) return words.slice(0, MAX_QUERY_WORDS);
  return all.filter((word) => /[\p{L}\p{N}]/u.test(word)).slice(-1);
}

/** A word that reads as a street type, so it can be given up when no street has that type. */
function looksLikeType(word: string): boolean {
  if (word === "пл") return true;
  return word.length >= MIN_IGNORED_TYPE_LENGTH &&
    ALL_SPELLINGS.some((spelling) => spelling.startsWith(word));
}

/**
 * Every query word must start a word of the name or of the type. Order: by name alone, then
 * with the type, then with the type ignored («вулиця Свободи» still finds the boulevard).
 */
export function matchStreets<T extends { search: string; type: StreetType }>(
  streets: readonly T[], query: string, limit = 20,
): T[] {
  const words = searchWords(query);
  if (!words.length) return [];
  // Two ways to give up the type: drop what reads as one, or compare as addresses are compared.
  // The second keeps «провулок про», where the name itself starts like a type.
  const nameOnly = [
    words.filter((word) => !looksLikeType(word)),
    streetKey(query.slice(0, MAX_QUERY_LENGTH)).words.slice(0, MAX_QUERY_WORDS),
  ].filter((list) => list.length);

  const byName: T[] = [];
  const withType: T[] = [];
  const typeIgnored: T[] = [];
  for (const street of streets) {
    // Each part of a double name («Марка-Вовчок») can be typed on its own.
    const name = ` ${street.search} ${street.search.replace(/(?<=\p{L})-(?=\p{L})/gu, " ")}`;
    const inName = (word: string) => name.includes(` ${word}`);
    const inType = (word: string) =>
      TYPE_SPELLINGS[street.type].some((spelling) => spelling.startsWith(word));

    if (words.every(inName)) byName.push(street);
    else if (words.every((word) => inName(word) || inType(word))) withType.push(street);
    else if (nameOnly.some((list) => list.every(inName))) typeIgnored.push(street);
  }
  return [...byName, ...withType, ...typeIgnored].slice(0, limit);
}
