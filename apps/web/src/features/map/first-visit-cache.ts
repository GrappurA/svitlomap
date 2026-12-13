// On the very first visit the map starts loading before the service worker is in control,
// so the worker never sees those requests. Once it is, the page asks for the same URLs again
// (normally answered by the browser's HTTP cache). Only what the map itself asked for.
import type { Map as MapLibre } from "maplibre-gl";

const BASEMAP = "https://tiles.openfreemap.org/";

/** Null when the service worker is already in control, or there is none. */
export function firstVisitCache(styleUrl: string) {
  if (!("serviceWorker" in navigator) || navigator.serviceWorker.controller) return null;
  const pending = new Set([styleUrl]);
  const flush = () => {
    if (!navigator.serviceWorker.controller) return;
    for (const url of pending) fetch(url).catch(() => {});
    pending.clear();
  };

  return {
    /** Notes each basemap URL; leaves the request as it is. */
    transformRequest(url: string): undefined {
      if (url.startsWith(BASEMAP)) pending.add(url);
    },
    /** Returns the cleanup. */
    attach(map: MapLibre): () => void {
      map.on("idle", flush);
      navigator.serviceWorker.addEventListener("controllerchange", flush);
      return () => navigator.serviceWorker.removeEventListener("controllerchange", flush);
    },
  };
}
