// React access to the city data: a JSON file (places, streets) and the download progress.
import { useEffect, useState, useSyncExternalStore } from "react";
import { onCityFile } from "./city-files.ts";
import { loadProgress } from "./load-progress.ts";
import type { FileKey } from "./manifest.ts";

/** null while loading; failed is true if it could not be loaded and none is saved. */
export function useCityJson<T>(key: FileKey): { data: T | null; failed: boolean } {
  const [state, setState] = useState<{ data: T | null; failed: boolean }>({
    data: null, failed: false,
  });
  useEffect(() => {
    let latest = 0; // a newer file wins even if the older one parses slower
    return onCityFile(key, (file) => {
      const turn = ++latest;
      if (!file) return setState({ data: null, failed: false }); // another city was opened
      if (!file.blob) return setState((now) => (now.data ? now : { data: null, failed: true }));
      file.blob.text()
        .then((text) => turn === latest && setState({ data: JSON.parse(text) as T, failed: false }))
        .catch(() => turn === latest && setState((now) => (now.data ? now : { data: null, failed: true })));
    });
  }, [key]);
  return state;
}

export function useLoadProgress() {
  return useSyncExternalStore(loadProgress.subscribe, loadProgress.get);
}
