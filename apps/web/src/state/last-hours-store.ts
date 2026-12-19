// The last schedule that had hours, kept apart from the stored answer. A newer answer without
// hours (LOE has not published yet) replaces the stored one, but must not erase these hours.
import type { ScheduleAnswer } from "@svitlomap/shared";
import type { Groups } from "../app/contracts.ts";

const KEY = "svitlomap.last-hours";

export interface LastHours {
  date: string;                     // YYYY-MM-DD the hours are for
  groups: NonNullable<Groups>;
  sourceUpdatedAt: string | null;   // "YYYY-MM-DD HH:MM" Kyiv, LOE's own time
  fetchedAt: string | null;         // ISO 8601 UTC, our last check
}

/** Pure: the hours to keep after `answer` arrives. The newest date wins; a tie takes the answer. */
export function mergeLastHours(held: LastHours | null, answer: ScheduleAnswer | null): LastHours | null {
  const found: LastHours[] = [];
  if (answer?.groups) {
    found.push({
      date: answer.date, groups: answer.groups,
      sourceUpdatedAt: answer.sourceUpdatedAt, fetchedAt: answer.fetchedAt,
    });
  }
  const { tomorrow } = answer ?? {};
  if (tomorrow?.groups) {
    found.push({
      date: tomorrow.date, groups: tomorrow.groups,
      sourceUpdatedAt: tomorrow.sourceUpdatedAt, fetchedAt: answer?.fetchedAt ?? null,
    });
  }
  let best = held;
  for (const next of found) if (!best || next.date >= best.date) best = next;
  return best;
}

export function readLastHours(): LastHours | null {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as LastHours | null;
    return stored && typeof stored.date === "string" && stored.groups ? stored : null;
  } catch {
    return null;
  }
}

/** Reads the kept hours, adds `answer`'s, saves and returns them. */
export function rememberHours(answer: ScheduleAnswer | null): LastHours | null {
  const held = readLastHours();
  const next = mergeLastHours(held, answer);
  if (next && next !== held) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Full or blocked storage only costs the offline copy.
    }
  }
  return next;
}
