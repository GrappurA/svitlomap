// The city files the app has right now, one per key: the saved one at start, replaced when a
// newer one arrives. Map layers and React hooks subscribe; each is told about every new file, and
// with null when the files of a city that is no longer open go.
import type { FileKey } from "./manifest.ts";

export type CityFile = { blob: Blob; failed: false } | { blob: null; failed: true };
type Listener = (file: CityFile | null) => void;

const files = new Map<FileKey, CityFile>();
const listeners = new Map<FileKey, Set<Listener>>();

function tell(key: FileKey, file: CityFile): void {
  files.set(key, file);
  for (const listener of listeners.get(key) ?? []) listener(file);
}

export function currentFile(key: FileKey): CityFile | null {
  return files.get(key) ?? null;
}

/** Calls `listener` now if the file is there, and again for each newer one. Returns the undo. */
export function onCityFile(key: FileKey, listener: Listener): () => void {
  const set = listeners.get(key) ?? new Set();
  listeners.set(key, set);
  set.add(listener);
  const now = files.get(key);
  if (now) listener(now);
  return () => set.delete(listener);
}

/** A switch to another data set: the old files leave the screen at once. */
export function clearFiles(): void {
  files.clear();
  for (const set of listeners.values()) for (const listener of set) listener(null);
}

export function deliverFile(key: FileKey, blob: Blob): void {
  tell(key, { blob, failed: false });
}

/** Only when there is nothing to show at all: a file already shown stays. */
export function failFile(key: FileKey): void {
  if (!files.get(key)?.blob) tell(key, { blob: null, failed: true });
}
