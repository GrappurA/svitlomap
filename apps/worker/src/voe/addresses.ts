// Pure: VOE's address text into settlements, streets and house keys.
import { houseKey } from "@svitlomap/shared";

export interface VoeStreet { settlement: string; street: string; houses: string[] }

const SETTLEMENT = /(?:^|,)\s*([А-ЯІЇЄҐ][А-ЯІЇЄҐ'’ -]{2,}):/g;

/** «ВІННИЦЯ: вулиця Х 1,2; * 1-й У 3,5А,ДЕСНА: …». Pieces without a house number are left out. */
export function readAddresses(text: string): VoeStreet[] {
  const marks = [...text.matchAll(SETTLEMENT)];
  return marks.flatMap((mark, index) => {
    const part = text.slice(mark.index + mark[0].length, marks[index + 1]?.index);
    return part.split(";").flatMap((piece) => {
      const found = /^(.*\S)\s+(\S+)$/.exec(piece.trim());
      if (!found) return [];
      const houses = [...new Set(found[2]!.split(",").filter((h) => /^\d/.test(h)).map(houseKey))];
      return houses.length ? [{ settlement: mark[1]!.trim(), street: found[1]!, houses }] : [];
    });
  });
}
