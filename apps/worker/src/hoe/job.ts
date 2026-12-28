// Хмельницький's outages by address: both lists read, matched to our houses, stored beside
// Вінниця's (table city_outages).
import { kyivDate, kyivStamp, noticeState, stampMs } from "@svitlomap/shared";
import { cityStreets, saveOutages, touchOutages } from "../db/city-outages.ts";
import { placeListRows, sha256 } from "../outages/place-rows.ts";
import { settlementFinders } from "../outages/settlement-finders.ts";
import type { Fetcher } from "../schedule/loe-client.ts";
import type { OurStreet } from "../voe/street-match.ts";
import { readHoeList } from "./client.ts";
import { HOE_FIXES, hoeStreet } from "./names.ts";
import { CITY_NAME, type HoeRow, parseHoeList } from "./parse.ts";

export const HOE_CITY = "khmelnytskyi";
const NAMES_LOGGED = 8;

export const hoeFinders = (streets: readonly OurStreet[]) =>
  settlementFinders(streets, CITY_NAME, HOE_FIXES, hoeStreet);

/** An ended row is dropped; one still far ahead is kept, as the page may not change before it. */
function ended(row: HoeRow, stamp: string): boolean {
  return noticeState(row, stamp) === "over" && stampMs(row.from) <= stampMs(stamp);
}

/** Throws when a list fails: half of them would read as «no outage», so the old copy is kept. */
export async function updateHoeOutages(db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  const at = now.toISOString();
  const today = kyivDate(now);
  const emergency = await readHoeList(fetcher, 1, today);
  const planned = await readHoeList(fetcher, 2, today);
  // The page is hashed before it is read: reading a long one costs CPU, and it seldom changes.
  const hash = await sha256(`${emergency}\n${planned}`);
  if (await touchOutages(db, HOE_CITY, at, hash)) return;
  const stamp = kyivStamp(at)!;
  const rows = [...parseHoeList(emergency, "e"), ...parseHoeList(planned, "p")]
    .filter((row) => !ended(row, stamp));
  const find = hoeFinders(rows.length ? await cityStreets(db, HOE_CITY) : []);
  const { notices, houses, placed, unknown } = await placeListRows(db, HOE_CITY, find, rows, (row) => row.streets);
  await saveOutages(db, HOE_CITY, at, hash, notices);
  console.log(`hoe outages: ${rows.length} open, ${placed} of ${houses} houses placed`
    + (unknown.length ? ` · unknown streets ${unknown.length}: ${unknown.slice(0, NAMES_LOGGED).join(", ")}` : ""));
}
