import { isStale, type ScheduleAnswer } from "@svitlomap/shared";
import { barText, notPublishedToday } from "./schedule-bar-text.ts";
import type { Groups } from "./contracts.ts";

export function ScheduleBar(props: {
  answer: ScheduleAnswer | null; groups: Groups; hoursDate: string | null; updatedAt: string | null;
  offline: boolean; today: string; now: Date;
}) {
  const { answer, groups, hoursDate, updatedAt, offline, today, now } = props;
  const stale = !!groups && isStale(answer?.fetchedAt ?? null, now);
  const text = barText({
    hasHours: !!groups, hoursDate, updatedAt, offline, stale, today,
    notPublished: notPublishedToday(answer, today),
  });
  return (
    <div className={`schedule-bar${text.banner ? " old-hours" : ""}`} role="status">
      {text.banner && <div className="old-hours-banner">{text.banner}</div>}
      {text.line}{text.warning && <strong> · {text.warning}</strong>}
    </div>
  );
}
