// The last report feed received, kept on the phone so the map opens with it offline.
// Old reports need no cleanup here: the rules ignore them by their age.
import type { ReportFeed } from "@svitlomap/shared";
import { parseFeed } from "./report-feed.ts";

const KEY = "svitlomap.reports";

export function readFeed(): ReportFeed | null {
  try {
    return parseFeed(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return null;
  }
}

export function writeFeed(feed: ReportFeed): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(feed));
  } catch {
    // Full or blocked storage only costs the offline copy.
  }
}
