// Pure helpers for a saved line's outage periods in one day, in Kyiv minutes since midnight.
import type { ScheduleGroups } from "./schedule-parse.ts";
import type { Outage, Subqueue } from "./types.ts";

export const DAY_MINUTES = 24 * 60;

/** "HH:MM" to minutes. Without split or map: planning pushes calls it many times per phone. */
export function toMinutes(time: string): number {
  const colon = time.indexOf(":");
  return colon < 0 ? NaN : Number(time.slice(0, colon)) * 60 + Number(time.slice(colon + 1));
}

/** 0..1440 to "HH:MM"; 1440 is "24:00", as LOE writes an outage ending at midnight. */
export function fromMinutes(minutes: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Sorted, with touching or overlapping periods joined. */
export function joinPeriods(outages: readonly Outage[]): Outage[] {
  const joined: [number, number][] = [];
  const sorted = outages.map((o): [number, number] => [toMinutes(o.from), toMinutes(o.to)])
    .filter(([from, to]) => to > from)
    .sort((a, b) => a[0] - b[0]);
  for (const [from, to] of sorted) {
    const previous = joined.at(-1);
    if (previous && from <= previous[1]) previous[1] = Math.max(previous[1], to);
    else joined.push([from, to]);
  }
  return joined.map(([from, to]) => ({ from: fromMinutes(from), to: fromMinutes(to) }));
}

/** A line's outages: the union over its subqueues; null when any of them is unknown. */
export function linePeriods(
  groups: ScheduleGroups | null | undefined, subqueues: readonly Subqueue[],
): Outage[] | null {
  if (!groups || !subqueues.length) return null;
  const all: Outage[] = [];
  for (const subqueue of subqueues) {
    const outages = groups[subqueue];
    if (!outages) return null;
    all.push(...outages);
  }
  return joinPeriods(all);
}

/** The part after `fromMinute`: ended periods dropped, a running one cut to start there. */
export function periodsAfter(periods: readonly Outage[], fromMinute: number): Outage[] {
  return periods.filter((p) => toMinutes(p.to) > fromMinute).map((p) => ({
    from: fromMinutes(Math.max(toMinutes(p.from), fromMinute)),
    to: p.to,
  }));
}

export function samePeriods(a: readonly Outage[], b: readonly Outage[]): boolean {
  return a.length === b.length && a.every((p, i) => p.from === b[i]!.from && p.to === b[i]!.to);
}
