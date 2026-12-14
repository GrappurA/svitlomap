// Pure: the countdown to the scheduled return of power, for saved lines and building popups.
// «очікується» because it is only the schedule's word, not a confirmed return.
import { kyivMinutes, type Outage, type PowerState } from "@svitlomap/shared";

export interface ReturnCountdown {
  label: string;          // the status without its time, which `text` already says
  text: string;
}

/** Minutes as «20 хв», «2 год» or «1 год 20 хв». */
export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} хв`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} год ${rest} хв` : `${hours} год`;
}

/**
 * Null unless the schedule says the power is off now. A status set by confirmed reports has no
 * `until`, so it gets no countdown. `tomorrow` holds the line's periods for tomorrow when they
 * are known (saved lines only): an outage ending at 24:00 then shows its real end.
 */
export function returnCountdown(
  { status, until }: PowerState, now: Date, tomorrow?: readonly Outage[] | null,
): ReturnCountdown | null {
  if (status !== "red" || until === null) return null;
  const [hours, mins] = until.split(":").map(Number) as [number, number];
  const left = hours * 60 + mins - kyivMinutes(now);
  if (left <= 0) return null;
  if (until === "24:00" && tomorrow) {
    // It goes on after midnight when tomorrow's first outage starts at 00:00.
    const first = tomorrow[0];
    if (first && first.from === "00:00") {
      const [h, m] = first.to.split(":").map(Number) as [number, number];
      const total = left + h * 60 + m;
      return { label: "без світла", text: `Світло очікується о ${first.to} завтра (через ${duration(total)})` };
    }
    return { label: "без світла", text: `Світло очікується опівночі (через ${duration(left)})` };
  }
  const rest = `(через ${duration(left)})`;
  // "24:00" is midnight; without tomorrow's schedule, what follows it is not known.
  const text = until === "24:00"
    ? `Світло очікується опівночі ${rest}, далі невідомо`
    : `Світло очікується о ${until} ${rest}`;
  return { label: "без світла", text };
}
