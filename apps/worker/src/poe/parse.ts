// Pure: an answer of poe.pl.ua/customs/disconnection-gavapi.php into rows. It is JSON whose
// `out_text` is one table row: start, end, addresses, kind.
import { houseKey, type NoticeKind } from "@svitlomap/shared";
import type { RowStreet } from "../outages/place-rows.ts";

export interface PoeRow {
  id: string;
  kind: NoticeKind;
  from: string;
  until: string | null;
  confirmed: boolean;
  streets: RowStreet[];
}

/** ГПВ is the hourly schedule, which the app has; a kind we do not know is left out. */
function kindOf(type: string): NoticeKind | null {
  if (/ГПВ|погодинн/i.test(type)) return null;
  if (/обмеж|ГАВ/i.test(type)) return "limits";
  if (/аварійн/i.test(type)) return "emergency";
  return /планов/i.test(type) ? "planned" : null;
}

function stampOf(text: string): string | null {
  const [, d, m, y, clock] = /^\s*(\d\d)\.(\d\d)\.(\d{4}) (\d\d:\d\d)/.exec(text) ?? [];
  return clock ? `${y}-${m}-${d} ${clock}` : null;
}

/** «42-А» → «42А»; a range, a Latin letter with no Cyrillic twin or anything else is left out. */
function house(text: string): string[] {
  const key = houseKey(text.trim());
  return /^\d+[А-ЯІЇЄҐ]?(\/\d+[А-ЯІЇЄҐ]?)?$/.test(key) ? [key] : [];
}

const SETTLEMENT = /^<b>(?:м|с|смт|сщ|с-ще|х)\.\s*([^<]+)<\/b>$/;
const STREET = /^<b>([^<]+)<\/b>\s*\(б\.\s*([^()]*)\)$/;
/** «Розсошенці, вул.Полтавська, 1, пр.272»: one building, then maybe a flat or an office. */
const ONE_HOUSE = /^([^<,]+),\s*([^<,]+),\s*([^<,]+)(?:,\s*[^<]*)?$/;

/** The company repeats a street in several forms, so its houses are joined. */
export function readPoeAddresses(cell: string): RowStreet[] {
  const found = new Map<string, RowStreet>();
  let settlement: string | null = null;
  const add = (street: string, houses: string[]) => {
    if (!settlement || !houses.length) return;
    const name = street.replace(/\s+/g, " ").trim();
    const key = `${settlement}/${name.replace(/\s/g, "")}`;
    const held = found.get(key);
    if (held) held.houses = [...new Set([...held.houses, ...houses])];
    else found.set(key, { settlement, street: name, houses: [...new Set(houses)] });
  };
  for (const part of cell.split(/<br\s*\/?>/i)) {
    const line = part.trim().replace(/,$/, "").trim();
    const place = SETTLEMENT.exec(line);
    if (place) {
      settlement = place[1]!.trim();
      continue;
    }
    const street = STREET.exec(line);
    if (street) {
      add(street[1]!, street[2]!.split(",").flatMap(house));
      continue;
    }
    const one = ONE_HOUSE.exec(line);
    if (one && one[1]!.trim() === settlement) add(one[2]!, house(one[3]!));
  }
  return [...found.values()];
}

/** Throws on anything but the known form, so that a changed answer keeps the old copy. */
export function parsePoeList(text: string): PoeRow[] {
  const list: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
  if (!Array.isArray(list)) throw new Error("poe: not a list");
  return list.flatMap((item, index) => {
    const html = (item as { out_text?: unknown } | null)?.out_text;
    const cells = typeof html === "string"
      ? [...html.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((cell) => cell[1]!) : [];
    const from = stampOf(cells[0] ?? "");
    if (cells.length !== 4 || !from) throw new Error("poe: unreadable outage row");
    const kind = kindOf(cells[3]!);
    if (!kind) return [];
    const streets = readPoeAddresses(cells[2]!);
    return [{ id: `${index}`, kind, from, until: stampOf(cells[1]!), confirmed: true, streets }];
  });
}
