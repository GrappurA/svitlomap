// Which lines have alerts on, kept on this phone only.
import { type AlertRecords, parseRecords } from "./alert-model.ts";

const KEY = "svitlomap.alerts";

let unsaved: AlertRecords | null = null; // the copy in use while the storage refuses writes

/** Read afresh each time, so a line turned off in another tab is not sent again. */
export function readRecords(): AlertRecords {
  if (unsaved) return unsaved;
  try {
    return parseRecords(localStorage.getItem(KEY));
  } catch {
    return {};
  }
}

/** false: the storage is full or blocked. */
export function writeRecords(records: AlertRecords): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
    unsaved = null;
    return true;
  } catch {
    unsaved = records;
    return false;
  }
}
