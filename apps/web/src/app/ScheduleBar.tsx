import { isStale, KYIV_ZONE, type ScheduleAnswer } from "@svitlomap/shared";
import type { Groups } from "./contracts.ts";

const time = new Intl.DateTimeFormat("uk-UA", {
  timeZone: KYIV_ZONE, hour: "2-digit", minute: "2-digit",
});

export function ScheduleBar(props: {
  answer: ScheduleAnswer | null; groups: Groups; offline: boolean; now: Date;
}) {
  const { answer, groups, offline, now } = props;
  const old = groups && isStale(answer?.fetchedAt ?? null, now);
  const updated = groups && answer?.fetchedAt
    ? `Оновлено о ${time.format(new Date(answer.fetchedAt))}`
    : "Графік на сьогодні невідомий";
  return (
    <header className="schedule-bar" role="status">
      {updated} · Джерело: ЛОЕ{offline && " · офлайн"}{old && <strong> · дані можуть бути застарілими</strong>}
    </header>
  );
}
