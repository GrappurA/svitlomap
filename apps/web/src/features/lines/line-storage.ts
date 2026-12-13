// Saved lines are kept on this phone only.
import { parseLines, type SavedLine } from "./line-model.ts";

const KEY = "svitlomap.lines";

export function readLines(): SavedLine[] {
  try {
    return parseLines(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

/** false: the storage is full or blocked, so the change will not survive a reload. */
export function writeLines(lines: SavedLine[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
    return true;
  } catch {
    return false;
  }
}
