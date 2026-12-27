// Хмельницькобленерго's own outage lists. The site has no robots.txt and no bot check, and answers a
// deployed Worker (docs/gav-warning-plan.md).
import type { Fetcher } from "../schedule/loe-client.ts";
import { USER_AGENT } from "../gav/job.ts";

const URL = "https://hoe.com.ua/shutdown/eventlist";
const CITY_REM = "21";
const TIMEOUT_MS = 20_000;
const MAX_CHARS = 3_000_000;
const DAY = 86_400_000;

/** `today`: a Kyiv date «YYYY-MM-DD». An empty range is answered with a prompt, not a list. */
export function dateRange(today: string): string {
  const day = (offset: number) =>
    new Date(Date.parse(today) + offset * DAY).toISOString().slice(0, 10).split("-").reverse().join(".");
  return `${day(-2)} - ${day(3)}`;
}

/** `type`: 1 emergency, 2 planned. */
export async function readHoeList(fetcher: Fetcher, type: 1 | 2, today: string): Promise<string> {
  const response = await fetcher(URL, {
    method: "POST",
    headers: {
      "user-agent": USER_AGENT, "x-requested-with": "XMLHttpRequest",
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      TypeId: String(type), RemId: CITY_REM, PageNumber: "1", DateRange: dateRange(today),
    }).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const html = await response.text();
  if (html.length > MAX_CHARS) throw new Error("too large");
  return html;
}
