// Полтава's outages by house: the company's rows, sent in by scripts/outages/fetch.ts, matched to
// our houses and stored beside the other cities' (docs/poltava-outages-plan.md).
import { cityStreets } from "../db/city-outages.ts";
import { placeListRows } from "../outages/place-rows.ts";
import { settlementFinders } from "../outages/settlement-finders.ts";
import { storeSentRows } from "../outages/store-sent-rows.ts";
import type { OurStreet } from "../voe/street-match.ts";
import { ourPoltavaName, POE_FIXES, poeStreet } from "./names.ts";
import type { PoeRow } from "./parse.ts";

export const POE_CITY = "poltava";
const CITY_NAME = "Полтава";
/** The company's village names → those in our street names. */
const VILLAGES: Readonly<Record<string, string>> = {
  "Затурине": "Затурино", "Тахтаулове": "Тахтаулово", "Нижні Млини": "Н. Млини",
};

export const poeFinders = (streets: readonly OurStreet[]) => settlementFinders(
  streets.map((street) => ({ ...street, name: ourPoltavaName(street.name) })), CITY_NAME, POE_FIXES, poeStreet);

const streetsOf = (row: PoeRow) =>
  row.streets.map((one) => ({ ...one, settlement: VILLAGES[one.settlement] ?? one.settlement }));

export const storePoeRows = (db: D1Database, all: readonly PoeRow[], now: Date) =>
  storeSentRows(db, POE_CITY, all, now, async (rows) =>
    placeListRows(db, POE_CITY, poeFinders(rows.length ? await cityStreets(db, POE_CITY) : []), rows, streetsOf));
