// Pure comparison of two hours sources for one day (docs/vinnytsia-compare-plan.md).
// main is Svitlobot (half hours), backup is svitlo.live (whole hours).
import { outageMask } from "./hour-slots.ts";
import type { ScheduleGroups } from "./schedule-parse.ts";
import { SUBQUEUES } from "./subqueues.ts";
import type { Outage, Subqueue } from "./types.ts";

/**
 * same: identical. rounding: differ only inside hours where main is off for half of the hour.
 * differ: anything else. one_missing: only one source has it. none: neither has it.
 * error: a source failed to load or read.
 */
export type HoursMatch = "same" | "rounding" | "differ" | "one_missing" | "none" | "error";

/** Worst first: a day's summary is its worst subqueue. */
const ORDER: readonly HoursMatch[] = ["error", "differ", "one_missing", "rounding", "same", "none"];

export function compareOutages(main: Outage[] | null, backup: Outage[] | null): HoursMatch {
  if (main === null || backup === null) return main === backup ? "none" : "one_missing";
  const a = outageMask(main);
  const b = outageMask(backup);
  let rounding = false;
  for (let s = 0; s < a.length; s++) {
    if (a[s] === b[s]) continue;
    const first = s - (s % 2); // the hour's first half
    if (a[first] === a[first + 1]) return "differ"; // main is not off for half of this hour
    rounding = true;
  }
  return rounding ? "rounding" : "same";
}

export type DayMatches = Record<Subqueue, HoursMatch>;

/** Per subqueue; a failed source (null groups with failed set) makes every subqueue "error". */
export function compareDay(
  main: ScheduleGroups | null, backup: ScheduleGroups | null, failed: boolean,
): DayMatches {
  return Object.fromEntries(SUBQUEUES.map((g) => [
    g, failed ? "error" : compareOutages(main?.[g] ?? null, backup?.[g] ?? null),
  ])) as DayMatches;
}

export function worstMatch(matches: DayMatches): HoursMatch {
  const values = Object.values(matches);
  return ORDER.find((match) => values.includes(match)) ?? "none";
}

/** "same 10, rounding 2" style count, worst first. */
export function countMatches(matches: DayMatches): string {
  const values = Object.values(matches);
  return ORDER.filter((match) => values.includes(match))
    .map((match) => `${match} ${values.filter((v) => v === match).length}`)
    .join(", ");
}
