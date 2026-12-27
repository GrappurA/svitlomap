// Pure: a page of LOE's list of outages by house (power-api.loe.lviv.ua/api/pw_accidents) into rows.
// The numbers mean what LOE's own page prints for them (poweron.loe.lviv.ua, 2026-12-27).
import { houseKey, kyivStamp, type NoticeKind } from "@svitlomap/shared";
import type { RowStreet } from "../outages/place-rows.ts";

export interface LoeRow {
  id: string;
  kind: NoticeKind;
  from: string;
  until: string | null;
  confirmed: boolean;
  streets: RowStreet[];
}

export interface LoePage { total: number; items: unknown[] }

export function readPage(text: string): LoePage {
  const page = JSON.parse(text) as Record<string, unknown> | null;
  const total = page?.["hydra:totalItems"];
  const items = page?.["hydra:member"];
  if (typeof total !== "number" || !Array.isArray(items)) throw new Error("not LOE's outage list");
  return { total, items };
}

/** Null: the hourly schedule, which the app has; a «possible» outage; a number LOE does not explain. */
function kindOf(schedule: unknown, type: unknown): NoticeKind | null {
  if (schedule === 1 || schedule === 3) return "limits"; // ГАВ, СГАВ
  if (schedule !== 0) return null;
  if (type === 0) return "planned";
  if (type === 1) return "emergency";
  return type === 2 ? "switching" : null;
}

/** A range, «б/н» or anything else that is not one certain number is left out. */
function housesOf(text: string): string[] {
  return text.split(",").map((one) => houseKey(one.trim()))
    .filter((key) => /^\d+[А-ЯІЇЄҐ]?(\/\d+[А-ЯІЇЄҐ]?)?$/.test(key));
}

const stampOf = (value: unknown) => (typeof value === "string" ? kyivStamp(value) : null);

/**
 * The rows of a settlement's pages, one per kind and times. LOE repeats rows and gives them new ids
 * at every refresh, so its ids are not used. Throws on a row of another shape: the old copy is kept.
 */
export function parseLoeRows(items: readonly unknown[], settlement: string): LoeRow[] {
  const found = new Map<string, { kind: NoticeKind; from: string; until: string | null; streets: Map<string, Set<string>> }>();
  for (const item of items as Record<string, unknown>[]) {
    const street = (item.street as { name?: unknown } | null)?.name;
    const from = stampOf(item.dateEvent);
    if (typeof street !== "string" || typeof item.buildingNames !== "string" || !from) {
      throw new Error("unreadable outage row");
    }
    const kind = kindOf(item.switchSubReason, item.typeOff);
    if (!kind) continue;
    const until = stampOf(item.datePlanIn);
    const id = [settlement, kind, from, until ?? ""].join("|");
    const row = found.get(id) ?? { kind, from, until, streets: new Map() };
    const houses = row.streets.get(street) ?? new Set();
    for (const house of housesOf(item.buildingNames)) houses.add(house);
    row.streets.set(street, houses);
    found.set(id, row);
  }
  // Sorted, so the same outages in another order are the same rows (and the same hash).
  return [...found].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, { kind, from, until, streets }]) => ({
    id, kind, from, until, confirmed: true,
    streets: [...streets].filter(([, houses]) => houses.size).sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([street, houses]) => ({ settlement, street, houses: [...houses].sort() })),
  }));
}
