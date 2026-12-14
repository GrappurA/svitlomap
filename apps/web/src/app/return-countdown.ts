// Pure: the countdown to the scheduled return of power, for saved lines and building popups.
// «очікується» because it is only the schedule's word, not a confirmed return.
import { kyivMinutes, type PowerState } from "@svitlomap/shared";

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
 * `until`, so it gets no countdown.
 */
export function returnCountdown({ status, until }: PowerState, now: Date): ReturnCountdown | null {
  if (status !== "red" || until === null) return null;
  const [hours, mins] = until.split(":").map(Number) as [number, number];
  const left = hours * 60 + mins - kyivMinutes(now);
  if (left <= 0) return null;
  const rest = `(через ${duration(left)})`;
  // "24:00" is midnight; tomorrow is not looked at, so what follows it is not known.
  const text = until === "24:00"
    ? `Світло очікується опівночі ${rest}, далі невідомо`
    : `Світло очікується о ${until} ${rest}`;
  return { label: "без світла", text };
}
