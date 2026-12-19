import { oldHoursNearby, oldHoursTag } from "./schedule-bar-text.ts";

/** Small orange mark: these hours are from an earlier day. Nothing when the hours are today's. */
export function OldHoursTag({ date, wide }: { date: string | null | undefined; wide?: boolean }) {
  if (!date) return null;
  return <div className={wide ? "old-hours-line" : "old-hours-tag"}>{wide ? oldHoursNearby(date) : oldHoursTag(date)}</div>;
}
