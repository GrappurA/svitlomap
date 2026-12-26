// Вінниця's outages by address: VOE's lists, matched to our houses and stored as one row. Runs in
// the queue, so it has CPU time of its own (docs/cron-cpu-plan.md). Never throws: a failed run keeps
// the old copy, which the app stops believing after an hour.
import { kyivDate, kyivStamp, noticeState, type OutageNotice } from "@svitlomap/shared";
import { cityStreets, housePositions, saveOutages, touchOutages } from "../db/city-outages.ts";
import type { Fetcher } from "../schedule/loe-client.ts";
import { readAddresses } from "./addresses.ts";
import { readVoeRows } from "./client.ts";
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

export async function placeRows(
  db: D1Database, rows: readonly VoeRow[],
): Promise<{ notices: OutageNotice[]; houses: number; placed: number; unknown: string[] }> {
  const find = finders(await cityStreets(db, VOE_CITY));
  const unknown = new Set<string>();
  let houses = 0;
  const wanted = rows.map((row) => ({
    row,
    keys: readAddresses(row.addresses).flatMap(({ settlement, street, houses: numbers }) => {
      const finder = find.get(settlement);
      if (!finder) return []; // a village we do not cover
      houses += numbers.length;
      const id = finder(street);
      if (id === null) unknown.add(street);
      return id === null ? [] : numbers.map((house) => ({ id, key: `${id}/${house}` }));
    }),
  }));
  const ids = [...new Set(wanted.flatMap(({ keys }) => keys.map((one) => one.id)))];
  const positions = await housePositions(db, VOE_CITY, ids);
  let placed = 0;
  const notices = wanted.map(({ row, keys }): OutageNotice => {
    const points = keys.flatMap(({ key }) => {
      const at = positions.get(key);
      return at ? [at] : [];
    });
    placed += points.length;
    const { addresses: _, ...rest } = row;
    return { ...rest, points: [...new Map(points.map((p) => [p.join(), p])).values()] };
  });
  return { notices: notices.filter((one) => one.points.length), houses, placed, unknown: [...unknown] };
}

async function hashOf(rows: readonly VoeRow[]): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(rows)));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function updateVoeOutages(db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  try {
    const stamp = kyivStamp(now.toISOString())!;
    const rows = (await readVoeRows(fetcher, kyivDate(now)))
      .filter((row) => noticeState(row, stamp) !== "over");
    const at = now.toISOString();
    const hash = await hashOf(rows);
    if (await touchOutages(db, VOE_CITY, at, hash)) return;
    const { notices, houses, placed, unknown } = await placeRows(db, rows);
    await saveOutages(db, VOE_CITY, at, hash, notices);
    console.log(`voe outages: ${rows.length} open, ${placed} of ${houses} houses placed`
      + (unknown.length ? ` · unknown streets ${unknown.length}: ${unknown.slice(0, NAMES_LOGGED).join(", ")}` : ""));
  } catch (cause) {
    console.warn("voe outages:", cause instanceof Error ? cause.message : "error");
  }
}
