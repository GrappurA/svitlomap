// The saved lines in use, shared by the panel and the alerts, and kept on this phone.
import { writeLineNames } from "./line-names.ts";
import { addLine, markLine, removeLine, type SavedLine } from "./line-model.ts";
import { readLines, writeLines } from "./line-storage.ts";

export interface LinesSnapshot { lines: SavedLine[]; failed: boolean }

let snapshot: LinesSnapshot | null = null;
const listeners = new Set<() => void>();

export function getLinesSnapshot(): LinesSnapshot {
  snapshot ??= { lines: readLines(), failed: false };
  return snapshot;
}

export const getLines = () => getLinesSnapshot().lines;

export function subscribeLines(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function save(lines: SavedLine[]): void {
  snapshot = { lines, failed: !writeLines(lines) };
  void writeLineNames(lines);
  for (const listener of listeners) listener();
}

export function addSavedLine(line: Omit<SavedLine, "id">): void {
  // Not crypto.randomUUID: it is missing over plain HTTP.
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  save(addLine(getLines(), line, id));
}

export function setSavedPoint(id: string, point: { lat: number; lon: number }): void {
  save(markLine(getLines(), id, point));
}

export function removeSavedLine(id: string): void {
  save(removeLine(getLines(), id));
}
