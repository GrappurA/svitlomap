// svitlo.live's Вінниця oblast page (docs/data-sources.md).
import { parseSvitloLive, type ScheduleGroups } from "@svitlomap/shared";
import type { Fetcher } from "../schedule/loe-client.ts";
import { fetchText } from "./fetch-text.ts";

const PAGE_URL = "https://svitlo.live/vinnitsya";
const MAX_CHARS = 500_000; // the page is about 74 KB

/** The days on the page; throws when none can be read (the page always has today). */
export async function fetchSvitloLive(fetcher: Fetcher): Promise<Map<string, ScheduleGroups>> {
  const days = parseSvitloLive(await fetchText(fetcher, PAGE_URL, MAX_CHARS));
  if (days.size === 0) throw new Error("no readable schedule table");
  return days;
}
