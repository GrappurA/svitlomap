// The two public menu items. Their ids are observed, not documented, so check what comes back.
const BASE_URL = "https://api.loe.lviv.ua/api/menu_items/";
export const TODAY_ITEM = 238;
export const TOMORROW_ITEM = 256;

const TIMEOUT_MS = 15_000;
const MAX_BODY_CHARS = 200_000; // the real item is about 3 KB; bigger would cost too much CPU

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export async function fetchRawHtml(fetcher: Fetcher, item: number): Promise<string> {
  const response = await fetcher(`${BASE_URL}${item}`, {
    headers: { accept: "application/json", "user-agent": "schedule-fetcher/1.0" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const text = await response.text();
  if (text.length > MAX_BODY_CHARS) throw new Error("response too large");
  const rawHtml = (JSON.parse(text) as { rawHtml?: unknown } | null)?.rawHtml;
  if (typeof rawHtml !== "string") throw new Error("response has no rawHtml");
  return rawHtml;
}
