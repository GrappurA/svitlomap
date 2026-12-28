// Вінниця's outages by address: VOE's rows, matched to our houses and stored as one row of the
// database. The rows come from scripts/outages/fetch.ts (routes/outages.ts).
import { cityStreets } from "../db/city-outages.ts";
import { placeListRows } from "../outages/place-rows.ts";
import { storeSentRows } from "../outages/store-sent-rows.ts";
import { readAddresses } from "./addresses.ts";
import type { VoeRow } from "./parse.ts";
import { type OurStreet, streetFinder } from "./street-match.ts";

export const VOE_CITY = "vinnytsia";
const VILLAGE = "(Стрижавка)"; // how our street names mark the village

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

export const storeVoeRows = (db: D1Database, all: readonly VoeRow[], now: Date) =>
  storeSentRows(db, VOE_CITY, all, now, (rows) => placeRows(db, rows));
