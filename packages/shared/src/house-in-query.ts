// A house number typed after the street, in the street field: «Городоцька 15». Pure logic.

// 15, 15а, 15-А, 15/2, 12/3А, 24-В2, 1-3, «5 7». One letter only, and not «й»: «1-й», «40-річчя»
// and «1-го» belong to names.
const LETTER = String.raw`(?:\s*-?\s*(?!й)\p{L}(?!\p{L}))`;
const PART = String.raw`\d{1,4}${LETTER}?`;
const HOUSE = new RegExp(
  String.raw`^(.*?\p{L}.*?)[\s,]+(?:буд(?:инок)?\.?\s*|№\s*)*` +
  String.raw`(${PART}(?:(?:\s*[-/\\.,]\s*|\s+|(?<=\p{L}))${PART})?)[\s.,]*$`, "iu");

/** The street's part and the house number after it; no house when the text does not end in one. */
export function splitHouse(query: string): { street: string; house: string } {
  const [, street, house] = HOUSE.exec(query) ?? [];
  return street && house ? { street, house } : { street: query, house: "" };
}

const numbers = (text: string): string[] => text.match(/\d+/g) ?? [];

/**
 * The house number to carry over once a street is chosen. None when the number is the street's
 * own («Заозерний пров. 1» for «Заозерний пров. 1-й»), unless that one was typed too.
 */
export function typedHouse(query: string, streetName: string): string {
  const { street, house } = splitHouse(query);
  const first = numbers(house)[0];
  if (!first) return "";
  const own = numbers(streetName).includes(first) && !numbers(street).includes(first);
  return own ? "" : house;
}
