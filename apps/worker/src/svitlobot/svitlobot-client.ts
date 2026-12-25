// A city's 12 Svitlobot timetable files (CC BY 4.0, docs/data-sources.md), read «only if
// changed»: each file is asked with its last ETag, and a 304 costs almost nothing.
import {
  parseSvitlobot, type Subqueue, SUBQUEUES, subqueueLabel, type SvitlobotFile,
} from "@svitlomap/shared";
import type { Fetcher } from "../schedule/loe-client.ts";
import type { SvitlobotCity } from "./cities.ts";

const BASE_URL = "https://raw.githubusercontent.com/Svitlobot-official/timetables/main";
const MAX_CHARS = 50_000; // a file is about 1.7 KB
const TIMEOUT_MS = 15_000;
const USER_AGENT = "SvitloMap/1.0 (+https://svitlomap.online)";

export type Etags = Record<string, string>;
export type SvitlobotRead =
  | { changed: false }
  | { changed: true; files: SvitlobotFile[]; etags: Etags };

/** A cities.ts entry: its folder, and its city, which says how the files are named. */
type SvitlobotSource = Pick<SvitlobotCity, "city" | "folder">;

interface One { group: Subqueue; file: SvitlobotFile | null; etag: string | null }

async function fetchOne(
  fetcher: Fetcher, source: SvitlobotSource, group: Subqueue, etag: string | undefined,
): Promise<One> {
  const name = subqueueLabel(source.city, group);
  try {
    const response = await fetcher(`${BASE_URL}/${source.folder}/${name}.json`, {
      headers: { "user-agent": USER_AGENT, ...(etag && { "if-none-match": etag }) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 304) return { group, file: null, etag: etag ?? null };
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    if (text.length > MAX_CHARS) throw new Error("response too large");
    const file = parseSvitlobot(JSON.parse(text), group, name);
    if (!file) throw new Error("not a timetable");
    return { group, file, etag: response.headers.get("etag") };
  } catch (cause) {
    throw new Error(`${name}: ${(cause as Error).message}`);
  }
}

/**
 * `etags` null asks for every file in full. When all files answer 304 nothing changed; when only
 * some do, those are asked again in full, since a day is built from all 12. Throws when any fails.
 */
export async function readSvitlobot(
  fetcher: Fetcher, source: SvitlobotSource, etags: Etags | null,
): Promise<SvitlobotRead> {
  const first = await Promise.all(SUBQUEUES.map((g) => fetchOne(fetcher, source, g, etags?.[g])));
  if (first.every((one) => one.file === null)) return { changed: false };
  const all = await Promise.all(first.map((one) =>
    one.file ? one : fetchOne(fetcher, source, one.group, undefined)));
  const next: Etags = {};
  for (const one of all) if (one.etag) next[one.group] = one.etag;
  return { changed: true, files: all.map((one) => one.file!), etags: next };
}
