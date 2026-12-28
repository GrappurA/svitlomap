// Полтаваобленерго's list of outages that run now, read by scripts/outages/fetch.ts and not by the
// Worker, which the site never answers (docs/poltava-outages-plan.md). robots.txt allows it.
import type { Fetcher } from "../schedule/loe-client.ts";
import { RefusedError } from "../voe/client.ts";
import { parsePoeList, type PoeRow } from "./parse.ts";

const URL = "https://www.poe.pl.ua/customs/disconnection-gavapi.php";
const CITY_BRANCH = "23";
const TIMEOUT_MS = 30_000;
const MAX_CHARS = 2_000_000;

/** `today`: a Kyiv date «YYYY-MM-DD». Another date's list is empty. */
export async function readPoeRows(fetcher: Fetcher, today: string): Promise<PoeRow[]> {
  const date = today.split("-").reverse().join("-");
  const response = await fetcher(URL, {
    method: "POST",
    headers: { "x-requested-with": "XMLHttpRequest", "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      disconngav: JSON.stringify({ filialid: CITY_BRANCH, date_in: date }),
    }).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if ([401, 403, 429].includes(response.status)) throw new RefusedError(`poe: HTTP ${response.status}`);
  if (!response.ok) throw new Error(`poe: HTTP ${response.status}`);
  const text = await response.text();
  if (text.length > MAX_CHARS) throw new Error("poe: too large");
  return parsePoeList(text);
}
