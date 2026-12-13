// Mirrors scripts/import/common/address_key.py. Both are tested against address-key-cases.json.
import type { StreetType } from "./types.ts";

const TYPE_WORDS: Record<string, StreetType> = {
  "вулиця": "вулиця", "вул": "вулиця",
  "проспект": "проспект", "просп": "проспект", "пр-т": "проспект",
  "площа": "площа", "пл": "площа",
  "провулок": "провулок", "пров": "провулок",
  "бульвар": "бульвар", "б-р": "бульвар",
  "узвіз": "узвіз", "шосе": "шосе", "тупик": "тупик", "алея": "алея",
  "дорога": "дорога", "проїзд": "проїзд",
};

const LOOKALIKES: Record<string, string> = {
  A: "А", B: "В", C: "С", E: "Е", H: "Н", I: "І", K: "К", M: "М", O: "О", P: "Р", T: "Т", X: "Х",
};

/** Street type and name words. Initials such as "б." are dropped; no type means "вулиця". */
export function streetKey(name: string): { type: StreetType; words: string[] } {
  const text = name
    .toLowerCase()
    .replace(/[’ʼ‘`]/g, "'")
    .replace(/(?<![\p{L}\p{N}_'])\p{L}\./gu, " ");
  let type: StreetType = "вулиця";
  const words = new Set<string>();
  for (const word of text.match(/[\p{L}\p{N}_'-]+/gu) ?? []) {
    const found = Object.hasOwn(TYPE_WORDS, word) ? TYPE_WORDS[word] : undefined;
    if (found) type = found;
    else if (word.length > 1) words.add(word);
  }
  return { type, words: [...words].sort() };
}

export function houseKey(house: string): string {
  return house
    .replace(/[\s"'«».]/g, "")
    .replace(/(?<!\d)-|-(?!\d)/g, "") // a dash between digits is a range: keep it
    .toUpperCase()
    .replace(/[ABCEHIKMOPTX]/g, (letter) => LOOKALIKES[letter]!);
}
