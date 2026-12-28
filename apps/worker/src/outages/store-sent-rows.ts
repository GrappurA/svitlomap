// Lists read by the fetcher (scripts/outages/) and sent in: matched to our houses and stored.
import { kyivStamp, noticeState, type OutageNotice } from "@svitlomap/shared";
import { saveOutages, touchOutages } from "../db/city-outages.ts";
import { type PlacedRows, sha256 } from "./place-rows.ts";

const NAMES_LOGGED = 8;

export interface StoreResult { open: number; houses: number; placed: number; unchanged: boolean }

/** Stores a full list read just now. The same list as before only refreshes the time. */
export async function storeSentRows<Row extends Omit<OutageNotice, "points">>(
  db: D1Database, city: string, all: readonly Row[], now: Date,
  place: (rows: readonly Row[]) => Promise<PlacedRows>,
): Promise<StoreResult> {
  const at = now.toISOString();
  const stamp = kyivStamp(at)!;
  const rows = all.filter((row) => noticeState(row, stamp) !== "over");
  const hash = await sha256(JSON.stringify(rows));
  if (await touchOutages(db, city, at, hash)) {
    return { open: rows.length, houses: 0, placed: 0, unchanged: true };
  }
  const { notices, houses, placed, unknown } = await place(rows);
  await saveOutages(db, city, at, hash, notices);
  console.log(`${city} outages: ${rows.length} open, ${placed} of ${houses} houses placed`
    + (unknown.length ? ` · unknown streets ${unknown.length}: ${unknown.slice(0, NAMES_LOGGED).join(", ")}` : ""));
  return { open: rows.length, houses, placed, unchanged: false };
}
