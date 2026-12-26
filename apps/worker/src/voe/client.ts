// VOE's public outage lists. robots.txt allows them (checked 2026-12-26). The address ends in
// year/month/district, by the month an outage starts in.
import type { Fetcher } from "../schedule/loe-client.ts";
import { lastPage, parseVoePage, type VoeRow } from "./parse.ts";

const BASE_URL = "https://voe.com.ua/disconnection";
/** «Вінницькі МЕМ» (the city) and «Замостянський р-н» (Стрижавка and the city's edge). */
const DISTRICTS = [23, 25];
const MAX_PAGES = 4;
const MAX_CHARS = 2_000_000;
const TIMEOUT_MS = 20_000;
const DAY = 86_400_000;
const USER_AGENT = "SvitloMap/1.0 (+https://svitlomap.online)";

async function readPage(fetcher: Fetcher, path: string): Promise<string> {
  const response = await fetcher(`${BASE_URL}/${path}`, {
    headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  const html = await response.text();
  if (html.length > MAX_CHARS) throw new Error(`${path}: too large`);
  return html;
}

async function readList(fetcher: Fetcher, path: string): Promise<VoeRow[]> {
  const first = await readPage(fetcher, path);
  const rows = parseVoePage(first);
  for (let page = 1; page <= Math.min(lastPage(first), MAX_PAGES - 1); page++) {
    rows.push(...parseVoePage(await readPage(fetcher, `${path}?page=${page}`)));
  }
  return rows;
}

/** «2026/12»; `today` is a Kyiv date. */
const monthOf = (today: string, days: number) =>
  new Date(Date.parse(today) + days * DAY).toISOString().slice(0, 7).replace("-", "/");

/** Which lists to read: a month's edge needs the month before (still off) or after (planned). */
export function listPaths(today: string): string[] {
  const months = (days: readonly number[]) => [...new Set(days.map((n) => monthOf(today, n)))];
  return DISTRICTS.flatMap((district) => [
    ...months([0, -2]).map((month) => `emergency/${month}/${district}`),
    ...months([0, 3]).map((month) => `planned/${month}/${district}`),
  ]);
}

/** Every open row, once. Throws when any list fails: half a list would read as «no outage». */
export async function readVoeRows(fetcher: Fetcher, today: string): Promise<VoeRow[]> {
  const rows = new Map<string, VoeRow>();
  for (const path of listPaths(today)) {
    for (const row of await readList(fetcher, path)) rows.set(`${row.kind}:${row.id}`, row);
  }
  return [...rows.values()];
}
