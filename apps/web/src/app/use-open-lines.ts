import { useEffect } from "react";
import { type LinesDay, linesDayFromMessage, linesDayFromSearch } from "./open-link.ts";

/** The day named by the address at start, taken out of the address so a reload is plain. */
export function startLinesDay(): LinesDay | null {
  const day = linesDayFromSearch(location.search);
  if (day) history.replaceState(null, "", location.pathname);
  return day;
}

/** Calls `open` when the service worker asks an already open app to show «Мої місця». */
export function useOpenLinesMessage(open: (day: LinesDay) => void): void {
  useEffect(() => {
    const worker = navigator.serviceWorker;
    if (!worker) return;
    const listener = (event: MessageEvent) => {
      const day = linesDayFromMessage(event.data);
      if (day) open(day);
    };
    worker.addEventListener("message", listener);
    return () => worker.removeEventListener("message", listener);
  }, [open]);
}
