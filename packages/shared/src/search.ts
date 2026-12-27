// Pure street search over streets.json. streetKey alone is not enough: it compares whole addresses
// and drops the street type, but people type it, often only its start.
import { streetKey } from "./address-key.ts";
import { splitHouse } from "./house-in-query.ts";
import { LETTER_READINGS, plainText, quoteReadings } from "./search-text.ts";
import type { StreetType } from "./types.ts";

const MAX_QUERY_LENGTH = 100;
const MAX_QUERY_WORDS = 6;
const MIN_IGNORED_TYPE_LENGTH = 3;

/** How a type is typed or shown. Any start of these counts. */
const TYPE_SPELLINGS: Record<StreetType, readonly string[]> = {
  "вулиця": ["вулиця"], "проспект": ["проспект", "пр-т", "пр-кт"],
  "площа": ["площа"],
  "провулок": ["провулок"], "бульвар": ["бульвар", "б-р", "бул-р"], "узвіз": ["узвіз"],
  "шосе": ["шосе"], "тупик": ["тупик"], "алея": ["алея"], "дорога": ["дорога"],
  "проїзд": ["проїзд"], "завулок": ["завулок"],
};
/** «майдан» is a square too, but only once it cannot be the start of «Мазепи» or «Марка». */
const SQUARE = "майдан";
const isSquare = (word: string) => word.length > 3 && SQUARE.startsWith(word);
const ALL_SPELLINGS = Object.values(TYPE_SPELLINGS).flat();

/**
 * Words to look for. Single letters are initials («Т.»), unless nothing else is typed: then the
 * last one. Single digits go too: «1» of «Зіркова 1 (…)» is not in the street's search text.
 */
export function searchWords(query: string): string[] {
  const all = plainText(query.slice(0, MAX_QUERY_LENGTH)).match(/[\p{L}\p{N}_-]+/gu) ?? [];
  const words = all.filter((word) => word.length > 1);
  if (words.length) return words.slice(0, MAX_QUERY_WORDS);
  return all.filter((word) => /[\p{L}\p{N}]/u.test(word)).slice(-1);
}

/** A word that reads as a street type, so it can be given up when no street has that type. */
function looksLikeType(word: string): boolean {
  if (word === "пл" || isSquare(word)) return true;
  return word.length >= MIN_IGNORED_TYPE_LENGTH &&
    ALL_SPELLINGS.some((spelling) => spelling.startsWith(word));
}

/** A street's words as they can be typed: whole, each part of «Марка-Вовчок», «1й» for «1-й». */
function nameText(search: string): string {
  const name = plainText(search);
  const parts = name.replace(/(?<=\p{L})-(?=\p{L})/gu, " ");
  return ` ${name} ${parts} ${name.replace(/(?<=\d)-(?=\p{L})/gu, "")}`;
}

/** Streets for one reading of the letters: by name, then with the type, then the type ignored. */
function findStreets<T extends { search: string; type: StreetType }>(
  streets: readonly T[], query: string, read: (text: string) => string,
): T[] {
  const typed = searchWords(query);
  if (!typed.length) return [];
  const words = typed.map(read);
  // Two ways to give up the type: drop what reads as one, or compare as addresses are compared.
  // The second keeps «провулок про», where the name itself starts like a type.
  const nameOnly = [
    typed.filter((word) => !looksLikeType(word)),
    streetKey(query).words.map(plainText).filter(Boolean).slice(0, MAX_QUERY_WORDS),
  ].filter((list) => list.length).map((list) => list.map(read));

  const byName: T[] = [];
  const withType: T[] = [];
  const typeIgnored: T[] = [];
  for (const street of streets) {
    const name = read(nameText(street.search));
    const starts = (word: string) => name.includes(` ${word}`);
    // «Марка–Вовчок» typed with a dash also finds a name written without one.
    const inName = (word: string) => starts(word) ||
      (/\p{L}-\p{L}/u.test(word) && word.split("-").every(starts));
    const inType = (word: string) => (street.type === "площа" && isSquare(word)) ||
      TYPE_SPELLINGS[street.type].some((spelling) => read(spelling).startsWith(word));

    if (words.every(inName)) byName.push(street);
    else if (words.every((word) => inName(word) || inType(word))) withType.push(street);
    else if (nameOnly.some((list) => list.every(inName))) typeIgnored.push(street);
  }
  return [...byName, ...withType, ...typeIgnored];
}

/**
 * Every query word must start a word of the name or of the type. Order: by name alone, then
 * with the type, then with the type ignored («вулиця Свободи» still finds the boulevard). Then
 * the same without a house number at the end. Looser letters only when all this finds nothing.
 */
export function matchStreets<T extends { search: string; type: StreetType }>(
  streets: readonly T[], query: string, limit = 20,
): T[] {
  const text = query.slice(0, MAX_QUERY_LENGTH);
  const { street, house } = splitHouse(text);
  const queries = (house ? [text, street] : [text]).flatMap(quoteReadings);
  for (const read of LETTER_READINGS) {
    const found = new Set(queries.flatMap((item) => findStreets(streets, item, read)));
    if (found.size) return [...found].slice(0, limit);
  }
  return [];
}
