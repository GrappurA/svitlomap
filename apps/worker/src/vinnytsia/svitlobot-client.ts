// Svitlobot's 12 Вінниця timetable files (CC BY 4.0, docs/data-sources.md).
import { parseSvitlobot, SUBQUEUES, type SvitlobotFile } from "@svitlomap/shared";
import type { Fetcher } from "../schedule/loe-client.ts";
import { fetchText } from "./fetch-text.ts";

const BASE_URL = "https://raw.githubusercontent.com/Svitlobot-official/timetables/main/vinnytsia/";
const MAX_CHARS = 50_000; // a file is about 1.7 KB

/** All 12 files; throws when any fails to load or read. */
export async function fetchSvitlobot(fetcher: Fetcher): Promise<SvitlobotFile[]> {
  return Promise.all(SUBQUEUES.map(async (group) => {
    try {
      const file = parseSvitlobot(JSON.parse(await fetchText(fetcher, `${BASE_URL}${group}.json`,
        MAX_CHARS)), group);
      if (!file) throw new Error("not a timetable");
      return file;
    } catch (cause) {
      throw new Error(`${group}: ${(cause as Error).message}`);
    }
  }));
}
