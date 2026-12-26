// Вінниця's outages by address: VOE's rows, matched to our houses and stored as one row of the
// database. The rows come from scripts/outages/fetch.ts (routes/outages.ts).
import { kyivStamp, noticeState } from "@svitlomap/shared";
import { cityStreets, saveOutages, touchOutages } from "../db/city-outages.ts";
import { placeListRows, sha256 } from "../outages/place-rows.ts";
import { readAddresses } from "./addresses.ts";
import type { VoeRow } from "./parse.ts";
import { type OurStreet, streetFinder } from "./street-match.ts";

export const VOE_CITY = "vinnytsia";
const VILLAGE = "(Стрижавка)"; // how our street names mark the village
const NAMES_LOGGED = 8;

/** The city's streets and the village's are told apart: many names are in both. */
function finders(streets: readonly OurStreet[]) {
  const village = streets.filter((street) => street.name.includes(VILLAGE))
    .map((street) => ({ ...street, name: street.name.replace(VILLAGE, "") }));
  return new Map([
    ["ВІННИЦЯ", streetFinder(streets.filter((street) => !street.name.includes(VILLAGE)))],
    ["СТРИЖАВКА", streetFinder(village)],
  ]);
}

export async function placeRows(db: D1Database, rows: readonly VoeRow[]) {
  const find = finders(await cityStreets(db, VOE_CITY));
  return placeListRows(db, VOE_CITY, find, rows, (row) => readAddresses(row.addresses));
}

export interface StoreResult { open: number; houses: number; placed: number; unchanged: boolean }

/** Stores a full list read just now. The same list as before only refreshes the time. */
export async function storeVoeRows(db: D1Database, all: readonly VoeRow[], now: Date): Promise<StoreResult> {
  const at = now.toISOString();
  const stamp = kyivStamp(at)!;
  const rows = all.filter((row) => noticeState(row, stamp) !== "over");
  const hash = await sha256(JSON.stringify(rows));
  if (await touchOutages(db, VOE_CITY, at, hash)) {
    return { open: rows.length, houses: 0, placed: 0, unchanged: true };
  }
  const { notices, houses, placed, unknown } = await placeRows(db, rows);
  await saveOutages(db, VOE_CITY, at, hash, notices);
  console.log(`voe outages: ${rows.length} open, ${placed} of ${houses} houses placed`
    + (unknown.length ? ` · unknown streets ${unknown.length}: ${unknown.slice(0, NAMES_LOGGED).join(", ")}` : ""));
  return { open: rows.length, houses, placed, unchanged: false };
}
