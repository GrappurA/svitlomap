// Pure: what the ГАВ banner says. Which houses are off is not known, so it says nothing of them.
import { type GavAlert, kyivStamp } from "@svitlomap/shared";

const NAMES = {
  gav: "Аварійні відключення (ГАВ)", sgav: "Спеціальні аварійні відключення (СГАВ)",
} as const;

/** «08:40», or «26.12 23:10» for another day than today. */
function since(stamp: string, now: Date): string {
  const [date, clock] = stamp.split(" ") as [string, string];
  return date === kyivStamp(now.toISOString())!.slice(0, 10) ? clock : `${date.slice(8)}.${date.slice(5, 7)} ${clock}`;
}

export function gavText(alert: GavAlert, now: Date): string {
  return `${NAMES[alert.kind]} в області з ${since(alert.since, now)}. Графік може не діяти.`;
}
