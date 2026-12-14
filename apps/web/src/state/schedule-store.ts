// The last schedule received (both days), kept on the phone for offline use.
import type { ScheduleAnswer } from "@svitlomap/shared";
import { normalize } from "./schedule-roll.ts";

const KEY = "svitlomap.schedule";

export function readSchedule(): ScheduleAnswer | null {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as ScheduleAnswer | null;
    return stored && typeof stored.date === "string" ? normalize(stored) : null;
  } catch {
    return null;
  }
}

export function writeSchedule(answer: ScheduleAnswer): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(answer));
  } catch {
    // Full or blocked storage only costs the offline copy.
  }
}
