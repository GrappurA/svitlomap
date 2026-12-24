// The words of the status line and of the «old hours» tags. The source is the open city's.
import type { ScheduleAnswer } from "@svitlomap/shared";
import { openSources } from "../city-data/city-texts.ts";

const GENITIVE = [
  "січня", "лютого", "березня", "квітня", "травня", "червня",
  "липня", "серпня", "вересня", "жовтня", "листопада", "грудня",
];
const SHORT = [
  "січ.", "лют.", "бер.", "квіт.", "трав.", "черв.", "лип.", "серп.", "вер.", "жовт.", "лист.", "груд.",
];

function parts(date: string): { day: number; month: number } {
  const [, month, day] = date.split("-").map(Number) as [number, number, number];
  return { day, month: month - 1 };
}

/** «18 грудня» */
export function longDate(date: string): string {
  const { day, month } = parts(date);
  return `${day} ${GENITIVE[month]}`;
}

/** «18.12» */
export function shortDate(date: string): string {
  const { day, month } = parts(date);
  return `${String(day).padStart(2, "0")}.${String(month + 1).padStart(2, "0")}`;
}

/** Orange tag on a card or popup. */
export function oldHoursTag(hoursDate: string): string {
  return `за графіком ${shortDate(hoursDate)}`;
}

/** The orange line at the top of «Де зарядитись». */
export function oldHoursNearby(hoursDate: string): string {
  return `Місця пораховані за графіком ${shortDate(hoursDate)}, він може не збігатися з сьогоднішнім.`;
}

/** «Оновлено о 14:20», or «Оновлено 18 груд. о 14:20» when not today. `updatedAt`: "YYYY-MM-DD HH:MM". */
export function updatedText(updatedAt: string, today: string): string {
  const [date = "", time = ""] = updatedAt.split(" ");
  if (date === today) return `Оновлено о ${time}`;
  const { day, month } = parts(date);
  return `Оновлено ${day} ${SHORT[month]} о ${time}`;
}

/** The server says today's page is empty; an answer kept from another day says nothing. */
export function notPublishedToday(answer: ScheduleAnswer | null, today: string): boolean {
  return answer?.date === today && !!answer.notPublished;
}

export interface BarInput {
  hasHours: boolean;
  hoursDate: string | null;
  updatedAt: string | null;
  offline: boolean;
  stale: boolean;     // today's hours with an old last check
  today: string;
  notPublished?: boolean; // LOE's page for today is empty
}

export interface BarText {
  banner: string | null;   // loud and not closable, only for hours from another day
  line: string;
  warning: string | null;  // the mild warning for today's stale hours
}

export function barText(input: BarInput): BarText {
  const { hasHours, hoursDate, updatedAt, offline, stale, today } = input;
  const banner = hoursDate
    ? `⚠ Графік за ${longDate(hoursDate)} — може не збігатися з сьогоднішнім${offline ? " · офлайн" : ""}`
    : null;
  // Today's own hours, if the phone has them, matter more than the empty page.
  const unpublished = input.notPublished && (!hasHours || !!hoursDate);
  const updated = unpublished ? "ЛОЕ не опублікувало графік на сьогодні"
    : hasHours && updatedAt ? updatedText(updatedAt, today) : "Графік на сьогодні невідомий";
  return {
    banner,
    line: `${updated} · Джерело: ${openSources().hours}${offline && !hoursDate ? " · офлайн" : ""}`,
    warning: stale && !hoursDate ? "дані можуть бути застарілими" : null,
  };
}
