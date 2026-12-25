// Pure: hours published during the day itself (docs/unpublished-hours-plan.md, step 4). In the
// stored «today» record a line with periods null was seen while its day was not published; a line
// that is absent was not seen (just saved, or its copy was stale), so its hours are no news.
import {
  type Day, type LinePeriods, type LineSubqueues, periodsAfter, toMinutes,
} from "@svitlomap/shared";

/** The record that a phone got its «Графік на сьогодні» push: one a day. */
export const firstHoursKey = (date: string) => `${date}|first`;

/** Every subqueue is known or not published, and at least one is not published. */
function isUnpublished(
  line: LineSubqueues, today: Day, unpublished: ReadonlySet<string>,
): boolean {
  return line.subqueues.some((s) => unpublished.has(s))
    && line.subqueues.every((s) => unpublished.has(s) || !!today.groups?.[s]);
}

/**
 * The new «today» record: known periods; what was recorded before for a line now unknown; null
 * for a line whose day is not published. Any other line is left out.
 */
export function todayBaseline(
  old: readonly LinePeriods[], periods: readonly LinePeriods[], lines: readonly LineSubqueues[],
  today: Day, unpublished: ReadonlySet<string>,
): LinePeriods[] {
  return periods.flatMap((line, index): LinePeriods[] => {
    if (line.periods) return [line];
    const before = old.find((o) => o.lineId === line.lineId);
    if (before) return [before];
    return isUnpublished(lines[index]!, today, unpublished) ? [line] : [];
  });
}

/**
 * Lines whose hours have just been published, from `fromMinute` on. None when no outage is ahead;
 * a line whose outages are all over is left out, since «без відключень» would be wrong for it.
 */
export function firstHours(
  old: readonly LinePeriods[], periods: readonly LinePeriods[], fromMinute: number,
): LinePeriods[] {
  const lines = periods.flatMap((line): LinePeriods[] => {
    const before = old.find((o) => o.lineId === line.lineId);
    if (!line.periods || !before || before.periods !== null) return [];
    const ahead = periodsAfter(line.periods, fromMinute);
    return ahead.length || !line.periods.length ? [{ lineId: line.lineId, periods: ahead }] : [];
  });
  return lines.some((line) => line.periods!.length) ? lines : [];
}

/** The minute the last of these outages ends. */
export function lastEnd(lines: readonly LinePeriods[]): number {
  return Math.max(...lines.flatMap((line) => (line.periods ?? []).map((p) => toMinutes(p.to))));
}
