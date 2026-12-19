// Pure: counting failed runs of a city's hours source, and when the owner gets one email about it
// (after an hour of failures in a row, at most one a Kyiv day; docs/next-features-plan.md).
import { KYIV_ZONE, kyivDate } from "@svitlomap/shared";
import type { CityFetchState } from "../db/city-fetch-state.ts";
import { SENDER } from "../feedback/email.ts";

export const ALARM_AFTER_RUNS = 6; // the job runs every 10 minutes

export function afterRun(prev: CityFetchState, ok: boolean, at: string): CityFetchState {
  return ok
    ? { ...prev, lastSuccessAt: at, failCount: 0, failingSince: null }
    : { ...prev, failCount: prev.failCount + 1, failingSince: prev.failingSince ?? at };
}

export function alarmDue(state: CityFetchState, now: Date): boolean {
  return state.failCount >= ALARM_AFTER_RUNS && state.alarmDay !== kyivDate(now);
}

function kyivTime(iso: string | null): string {
  if (!iso) return "невідомо";
  return new Intl.DateTimeFormat("uk-UA", { timeZone: KYIV_ZONE, dateStyle: "short", timeStyle: "short" })
    .format(new Date(iso));
}

export function alarmEmail(state: CityFetchState, error: string, to: string) {
  return {
    to,
    from: SENDER,
    subject: "SvitloMap: Світлобот не відповідає",
    text: `Графіки Вінниці не оновлюються з ${kyivTime(state.failingSince)} (Київ), ` +
      `${state.failCount} спроб поспіль.\nОстання помилка: ${error}\n` +
      `Останнє успішне читання: ${kyivTime(state.lastSuccessAt)}.\n` +
      "Користувачі бачать останній графік (до 3 днів, з червоною смугою).\n",
  };
}
