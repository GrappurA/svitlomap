// Today's periods from now on, each with a green or red dot.
import type { Outage } from "@svitlomap/shared";
import { dayPeriods } from "./day-timeline.ts";
import { STATUS_COLORS } from "./status-style.ts";
import "./day-list.css";

export function DayList(props: { outages: Outage[] | null; now: Date }) {
  if (!props.outages) return <div className="day-unknown">графік невідомий</div>;
  return (
    <ul className="day-list">
      {dayPeriods(props.outages, props.now).map(({ on, text }) => (
        <li key={text}>
          <span className="dot" style={{ background: STATUS_COLORS[on ? "green" : "red"] }} />
          {text}
        </li>
      ))}
    </ul>
  );
}
