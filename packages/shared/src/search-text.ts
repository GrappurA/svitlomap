// How letters and marks are read in the street search. Pure text rules, used for what is typed
// and for the names alike; the keys addresses are stored under (address-key.ts) are not touched.

/** Lower case, any dash as «-», no apostrophes («деревянка» is «Дерев'янка»). */
export function plainText(text: string): string {
  return text.normalize("NFC").toLowerCase()
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/['’ʼ‘`´′]/g, "");
}

/** A " between letters can be an apostrophe («п"ята») or a quote mark («СТ"Урожай"»). */
export function quoteReadings(text: string): string[] {
  const joined = text.replace(/(?<=\p{L})["“”″](?=\p{L})/gu, "");
  return joined === text ? [text] : [joined, text];
}

const same = (text: string) => text;

/** Letters a Russian keyboard has instead: «Свободы», «Академика», and the Latin i. */
const loose = (text: string) => text
  .replace(/[іїыiï]/g, "и").replace(/[єёэ]/g, "е").replace(/ґ/g, "г").replace(/ъ/g, "");

/** «ї» typed as «е» too («Алее»), so all these vowels are one letter. */
const loosest = (text: string) => loose(text).replace(/е/g, "и");

/** Tried in this order, the next only when the one before finds nothing. */
export const LETTER_READINGS: readonly ((text: string) => string)[] = [same, loose, loosest];
