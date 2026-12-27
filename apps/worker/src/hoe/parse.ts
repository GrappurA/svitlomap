// Pure: an answer of Хмельницькобленерго's outage list (hoe.com.ua/shutdown/eventlist) into rows.
import { houseKey, type NoticeKind } from "@svitlomap/shared";
import type { RowStreet } from "../outages/place-rows.ts";

export interface HoeRow {
  id: string;
  kind: NoticeKind;
  from: string;
  until: string | null;
  confirmed: boolean;
  streets: RowStreet[]; // empty: a settlement we do not cover
}

export const CITY_NAME = "Хмельницький";
/** Its villages are ours only within this громада: names repeat across the region. */
const GROMADA = "Хмельницька";
const EMPTY = "Відключень не знайдено";

const clean = (text: string) => text.replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

function kindOf(type: string): NoticeKind | null {
  if (/обмеж|ГАВ/i.test(type)) return "limits";
  if (/аварійн/i.test(type)) return "emergency";
  return /планов/i.test(type) ? "planned" : null;
}

/** «м. Хмельницький (Хмельницька громада)» → the settlement's name, or null when it is not ours. */
function settlementOf(text: string): string | null {
  const found = /^(м\.|с\.|сщ\.|смт\.?|с-ще)\s*([^(]+?)\s*(?:\(\s*(\S+) громада\s*\))?$/.exec(text);
  if (!found) return null;
  const [, type, name, gromada] = found;
  if (type === "м.") return name === CITY_NAME ? name : null;
  return gromada === GROMADA ? name! : null;
}

/** «24-А», «25 А» → «24А», «25А»; a range, «б/н» or anything else is left out. */
function house(text: string): string[] {
  const key = houseKey(text.trim());
  return /^\d+[А-ЯІЇЄҐ]?(\/\d+[А-ЯІЇЄҐ]?)?$/.test(key) ? [key] : [];
}

const STREET = /<strong>([^<]*)<\/strong>\s*<span class="house">([^<]*)<\/span>/g;
const TIME = /<div class="stime">\s*(\d\d)\.(\d\d)\.(\d{4})(?:\s*<strong>(\d\d:\d\d)<\/strong>)?\s*<\/div>/g;

function readRow(block: string, id: string): HoeRow | null {
  const settlement = settlementOf(clean(block.slice(0, block.indexOf("</p>"))));
  const type = /<\/td>\s*<td>\s*([^<]*?)\s*<\/td>/.exec(block)?.[1];
  const times = [...block.matchAll(TIME)].map(([, d, m, y, clock]) => (clock ? `${y}-${m}-${d} ${clock}` : null));
  // created, start, expected return
  const from = times[1];
  if (type === undefined || !from) throw new Error("unreadable outage row");
  const kind = kindOf(type);
  if (!kind) return null;
  const streets = settlement === null ? [] : [...block.matchAll(STREET)].flatMap(([, street, houses]) => {
    const keys = [...new Set(houses!.split(",").flatMap(house))];
    return keys.length ? [{ settlement, street: clean(street!), houses: keys }] : [];
  });
  return { id, kind, from, until: times[2] ?? null, confirmed: true, streets };
}

/**
 * The rows of one list. Throws on anything that is neither this РЕМ's table nor its «nothing found»,
 * so that the prompt an empty date gets, or a changed page, keeps the old copy.
 */
export function parseHoeList(html: string, list: string): HoeRow[] {
  const heading = /<h3[^>]*events-heading[^>]*>([^<]*)</.exec(html)?.[1] ?? "";
  if (!heading.includes(`${CITY_NAME} РЕМ`)) throw new Error("not this РЕМ's list");
  const blocks = html.split('<p class="city">').slice(1);
  if (!blocks.length) {
    if (html.includes(EMPTY) && !html.includes("<table")) return [];
    throw new Error("no outage rows");
  }
  return blocks.flatMap((block, index) => readRow(block, `${list}-${index}`) ?? []);
}
