// Pure: from what is saved and what the fresh manifest names, which file to show at once, which
// to download, and which saved names to delete once the new one is saved.
import { type CityManifest, FILE_KEYS, type FileEntry, type FileKey } from "./manifest.ts";

export interface FileStep {
  key: FileKey;
  saved: string | null;     // the saved name to show at once
  fetch: FileEntry | null;  // the file to download (new or replaced)
  obsolete: string[];       // saved names to delete after `fetch` is saved
}
export interface FilePlan {
  steps: FileStep[];        // in load order
  kind: "first" | "update"; // nothing saved yet, or replacing saved files
  total: number;            // bytes to download
}

/** Pure: saved names per file key, from the saved URLs of one city. The last saved one wins. */
export function savedNames(urls: string[], folder: string): Map<FileKey, string[]> {
  const names = new Map<FileKey, string[]>();
  for (const url of urls) {
    const path = new URL(url, "https://x.invalid").pathname;
    if (!path.startsWith(folder)) continue;
    const name = path.slice(folder.length);
    const key = FILE_KEYS.find((k) => name.startsWith(`${k}.`));
    if (key && !name.includes("/")) names.set(key, [...(names.get(key) ?? []), name]);
  }
  return names;
}

export function planFiles(saved: Map<FileKey, string[]>, manifest: CityManifest | null): FilePlan {
  const steps = FILE_KEYS.map((key): FileStep => {
    const names = saved.get(key) ?? [];
    const wanted = manifest?.files[key] ?? null;
    const current = wanted && names.includes(wanted.name) ? wanted.name : (names.at(-1) ?? null);
    const fetch = wanted && current !== wanted.name ? wanted : null;
    const keep = fetch ? fetch.name : current;
    return { key, saved: current, fetch, obsolete: names.filter((name) => name !== keep) };
  });
  const total = steps.reduce((sum, step) => sum + (step.fetch?.size ?? 0), 0);
  return { steps, kind: saved.size === 0 ? "first" : "update", total };
}
