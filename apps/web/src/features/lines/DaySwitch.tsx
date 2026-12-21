// «Сьогодні | Завтра» at the top of «Мої місця»; «Завтра» waits until a saved address's city has published it.
import type { LinesDay } from "../../app/open-link.ts";
import { TOMORROW_NOT_PUBLISHED } from "./tomorrow-ready.ts";

export function DaySwitch(props: {
  day: LinesDay; tomorrowReady: boolean; onDay(day: LinesDay): void;
}) {
  const { day, tomorrowReady, onDay } = props;
  return (
    <div className="day-switch" role="group" aria-label="День">
      <button aria-pressed={day === "today"} onClick={() => onDay("today")}>Сьогодні</button>
      <button
        aria-pressed={day === "tomorrow"} disabled={!tomorrowReady}
        title={tomorrowReady ? undefined : TOMORROW_NOT_PUBLISHED}
        onClick={() => onDay("tomorrow")}
      >
        Завтра
      </button>
    </div>
  );
}
