// Pure, shared by every city: counting failed runs of an hours source, and when the owner gets one
// email about it (after an hour of failures in a row, at most one a Kyiv day).
import { KYIV_ZONE, kyivDate } from "@svitlomap/shared";
import type { CityFetchState } from "../db/city-fetch-state.ts";

export const ALARM_AFTER_RUNS = 6; // the jobs run every 10 minutes

export function afterRun(prev: CityFetchState, ok: boolean, at: string): CityFetchState {
  return ok
    ? { ...prev, lastSuccessAt: at, failCount: 0, failingSince: null }
    : { ...prev, failCount: prev.failCount + 1, failingSince: prev.failingSince ?? at };
}

export function alarmDue(state: CityFetchState, now: Date): boolean {
  return state.failCount >= ALARM_AFTER_RUNS && state.alarmDay !== kyivDate(now);
}

/** For a source that publishes nothing: one email for the whole run, however many days it lasts. */
export function emptyAlarmDue(state: CityFetchState): boolean {
  return state.failCount >= ALARM_AFTER_RUNS && state.alarmDay === null;
}

export function kyivTime(iso: string | null): string {
  if (!iso) return "невідомо";
  return new Intl.DateTimeFormat("uk-UA", { timeZone: KYIV_ZONE, dateStyle: "short", timeStyle: "short" })
    .format(new Date(iso));
}
