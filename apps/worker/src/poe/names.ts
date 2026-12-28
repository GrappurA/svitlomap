// Pure: how Полтаваобленерго writes a street, made ready for the shared matching (voe/street-match.ts).
import type { NameFixes } from "../voe/street-match.ts";

const SHORT: [RegExp, string][] = [
  [/^вул\./i, "вулиця "], [/^пров\./i, "провулок "], [/^просп?\./i, "проспект "],
  [/^бул(ьв)?\./i, "бульвар "], [/^пл\./i, "площа "], [/^туп\./i, "тупик "],
  [/^майдан\s/i, "вулиця майдан "], // our data has a square as a street named «… майдан»
];
const LATIN = "iIaAeEoOcCpPxX";
const CYRILLIC = "іІаАеЕоОсСрРхХ";

export function poeStreet(listed: string): string {
  let name = listed.replace(/[iIaAeEoOcCpPxX]/g, (letter) => CYRILLIC[LATIN.indexOf(letter)]!)
    .replace(/`/g, "'")
    .replace(/\([^()]*\)/g, " ") // «прос.Свободи (60-р Жовтня)»: the former name
    .replace(/\s+/g, " ").trim();
  for (const [short, full] of SHORT) {
    if (short.test(name)) {
      name = name.replace(short, full).replace(/\s+/g, " ");
      break;
    }
  }
  return name;
}

/** Our «Щепотьєва бульв.»: the type is kept beside the name, so the name goes without it. */
export const ourPoltavaName = (name: string) => name.replace(/\s*бульв\.(?=$|\s*\()/, "");

/**
 * «their name», then ours, where they differ and it is certainly the same street: the spellings the
 * address import settled by hand (scripts/import/poltava/aliases.py), and endings or hyphens.
 * Bare surnames («Гребінки») stay out, as in that import.
 */
const PAIRS: [string, string][] = [
  ["вулиця 23-го Вересня", "вулиця 23 Вересня"], ["вулиця Героїв-пожежників", "вулиця Героїв Пожежників"],
  ["вулиця Ярошенка", "вулиця Миколи Ярошенка"], ["вулиця Юрія Тимошенка", "вулиця Юрія Тимошенка Тарапуньки"],
  ["вулиця Князя Ігоря Святославича", "вулиця Князя Ігоря Святославовича"],
  ["вулиця Марії Башкирцевої", "вулиця Марії Башкірцевої"], ["вулиця Чорнухінська", "вулиця Чорнухинська"],
  ["провулок Спільчанський", "провулок Спілчанський"], ["вулиця Гната Хоткевича", "вулиця Г. Хоткевича"],
];

export const POE_FIXES: NameFixes = { pairs: new Map(PAIRS), doubtful: new Set() };
