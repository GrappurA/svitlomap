// Periods with a green or red dot: the rest of today, or with `whole` the whole day.
import type { Outage } from "@svitlomap/shared";
import { dayPeriods, wholeDayPeriods } from "./day-timeline.ts";
import { STATUS_COLORS } from "./status-style.ts";
import "./day-list.css";

export function DayList(props: { outages: Outage[] | null; now: Date; whole?: boolean }) {
  if (!props.outages) return <div className="day-unknown">графік невідомий</div>;
  const periods = props.whole ? wholeDayPeriods(props.outages) : dayPeriods(props.outages, props.now);
  return (
    <ul className="day-list">
      {periods.map(({ on, text }) => (
        <li key={text}>
          <span className="dot" style={{ background: STATUS_COLORS[on ? "green" : "red"] }} />
          {text}
        </li>
      ))}
    </ul>
  );
}
