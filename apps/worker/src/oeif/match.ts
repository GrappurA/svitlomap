// How two sources' hours for one day agree, per subqueue. Pure.
import { type Outage, outageMask, type ScheduleGroups, SUBQUEUES } from "@svitlomap/shared";

/** rounding: the same half hours, written differently. none: neither source knows the subqueue. */
export type Match = "same" | "rounding" | "differ" | "one_missing" | "none";

const WORST_FIRST: readonly Match[] = ["differ", "one_missing", "rounding", "same", "none"];

function matchOne(a: Outage[] | null, b: Outage[] | null): Match {
  if (a === null || b === null) return a === b ? "none" : "one_missing";
  if (JSON.stringify(a) === JSON.stringify(b)) return "same";
  return outageMask(a).join() === outageMask(b).join() ? "rounding" : "differ";
}

/** A source without the day at all is null. */
export function matchGroups(a: ScheduleGroups | null, b: ScheduleGroups | null) {
  const matches = Object.fromEntries(
    SUBQUEUES.map((g) => [g, matchOne(a?.[g] ?? null, b?.[g] ?? null)]),
  ) as Record<string, Match>;
  const seen = new Set(Object.values(matches));
  return { matches, summary: WORST_FIRST.find((m) => seen.has(m))! };
}
