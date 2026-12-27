// Львів's outages by house from LOE, matched to our houses and stored in city_outages
// (docs/gav-warning-plan.md, step C).
import { cityStreets, saveOutages, touchOutages } from "../db/city-outages.ts";
import { USER_AGENT } from "../gav/job.ts";
import { placeListRows, sha256 } from "../outages/place-rows.ts";
import type { Fetcher } from "../schedule/loe-client.ts";
import { CITY_NAME, loeFinders } from "./names.ts";
import { parseLoeRows, readPage } from "./parse.ts";

const URL = "https://power-api.loe.lviv.ua/api/pw_accidents";
const VILLAGE = "Оброшине";
/** LOE's ids of the settlements our map covers. */
const SETTLEMENTS: [string, number][] = [[CITY_NAME, 693], [VILLAGE, 781]];
const TIMEOUT_MS = 15_000;
const MAX_CHARS = 200_000; // 30 rows are about 24,000
const MAX_PAGES = 15; // of 30 rows; the free plan allows a run 50 requests
const NAMES_LOGGED = 8;

async function readSettlement(fetcher: Fetcher, id: number): Promise<unknown[]> {
  const items: unknown[] = [];
  for (let number = 1; number <= MAX_PAGES; number += 1) {
    const response = await fetcher(`${URL}?page=${number}&otg.id=&city.id=${id}&street.id=`, {
      headers: { accept: "application/ld+json", "user-agent": USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    if (text.length > MAX_CHARS) throw new Error("too large");
    const page = readPage(text);
    items.push(...page.items);
    if (items.length >= page.total) return items;
    if (!page.items.length) throw new Error("the list changed while it was read");
  }
  throw new Error("too many pages");
}

/** Throws when anything fails: half a list would read as «no outage», so the old copy is kept. */
export async function updateLoeOutages(db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  const rows = [];
  for (const [name, id] of SETTLEMENTS) rows.push(...parseLoeRows(await readSettlement(fetcher, id), name));
  const at = now.toISOString();
  const hash = await sha256(JSON.stringify(rows));
  if (await touchOutages(db, "lviv", at, hash)) return;
  const find = loeFinders(rows.length ? await cityStreets(db, "lviv") : [], [VILLAGE]);
  const { notices, houses, placed, unknown } = await placeListRows(db, "lviv", find, rows, (row) => row.streets);
  await saveOutages(db, "lviv", at, hash, notices);
  console.log(`loe outages: ${rows.length} open, ${placed} of ${houses} houses placed`
    + (unknown.length ? ` · unknown streets ${unknown.length}: ${unknown.slice(0, NAMES_LOGGED).join(", ")}` : ""));
}
