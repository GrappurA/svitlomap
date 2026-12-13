// Pure street search, used by the Worker and by the web app on streets.json.
import { streetKey } from "./address-key.ts";

const MAX_QUERY_LENGTH = 100;
const MAX_QUERY_WORDS = 6;

export function searchWords(query: string): string[] {
  return streetKey(query.slice(0, MAX_QUERY_LENGTH)).words.slice(0, MAX_QUERY_WORDS);
}

/** Every query word must start some word of the street's search text. */
export function matchStreets<T extends { search: string }>(
  streets: readonly T[], query: string, limit = 20,
): T[] {
  const words = searchWords(query).map((word) => ` ${word}`);
  if (!words.length) return [];
  return streets
    .filter((street) => words.every((word) => ` ${street.search}`.includes(word)))
    .slice(0, limit);
}
