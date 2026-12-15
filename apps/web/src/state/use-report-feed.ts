// Everyone's reports: fetched every minute, when back online and when the app is shown again.
// The last feed is kept on the phone. The same object is returned until the data changes, so
// the map only recomputes for a real change.
import type { ReportFeed } from "@svitlomap/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_FEED, feedKey, parseFeed } from "./report-feed.ts";
import { readFeed, writeFeed } from "./report-feed-store.ts";

const REFRESH_MS = 60 * 1000;

export interface ReportFeedState {
  feed: ReportFeed;
  offline: boolean;   // the last fetch failed; the feed is the one kept on the phone
  /** Fetch now. fresh: also replace the browser's copy, as right after sending a report. */
  refresh(fresh?: boolean): Promise<void>;
}

export function useReportFeed(): ReportFeedState {
  const [feed, setFeed] = useState<ReportFeed>(() => readFeed() ?? EMPTY_FEED);
  const [offline, setOffline] = useState(false);
  const held = useRef({ key: feedKey(feed), started: 0, applied: 0 });

  const refresh = useCallback(async (fresh = false) => {
    const order = ++held.current.started;
    try {
      // Both always ask the server: a copy kept by the browser must never hide new reports.
      const response = await fetch("/api/reports", { cache: fresh ? "reload" : "no-cache" });
      if (!response.ok) throw new Error(`reports: ${response.status}`);
      const next = parseFeed(await response.json());
      if (!next) throw new Error("reports: not a feed");
      // An older request that finishes late must not replace a newer answer.
      if (order < held.current.applied) return;
      held.current.applied = order;
      setOffline(false);
      const key = feedKey(next);
      if (key === held.current.key) return;
      held.current.key = key;
      writeFeed(next);
      setFeed(next);
    } catch {
      if (order >= held.current.applied) setOffline(true);
    }
  }, []);

  useEffect(() => {
    const load = () => void refresh();
    const shown = () => {
      if (document.visibilityState === "visible") load();
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener("online", load);
    document.addEventListener("visibilitychange", shown);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", load);
      document.removeEventListener("visibilitychange", shown);
    };
  }, [refresh]);

  return { feed, offline, refresh };
}
