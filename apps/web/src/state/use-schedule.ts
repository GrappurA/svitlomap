import { DEFAULT_CITY, kyivDate, type ScheduleAnswer } from "@svitlomap/shared";
import { useEffect, useMemo, useState } from "react";
import { hoursForToday } from "./hours-for-today.ts";
import { type LastHours, rememberHours } from "./last-hours-store.ts";
import type { Groups } from "../app/contracts.ts";
import { refreshWhileShown } from "./refresh-while-shown.ts";
import { mergeAnswer, rollToDate, tomorrowGroups } from "./schedule-roll.ts";
import { readSchedule, writeSchedule } from "./schedule-store.ts";

const REFRESH_MS = 5 * 60 * 1000;

export type CitySchedule = ReturnType<typeof useSchedule>;

/**
 * One city's schedule: the copy on the phone at once, then fetched every 5 minutes while shown.
 * `enabled` false: only the copy on the phone, no requests (a city nothing on screen needs).
 */
export function useSchedule(now: Date, city = DEFAULT_CITY, enabled = true) {
  const [stored, setStored] = useState<ScheduleAnswer | null>(() => readSchedule(city));
  const [last, setLast] = useState<LastHours | null>(() => rememberHours(readSchedule(city), city));
  const [offline, setOffline] = useState(false);
  const date = kyivDate(now);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load = async () => {
      try {
        const url = `/api/schedule?city=${encodeURIComponent(city)}`;
        const response = await fetch(url, { cache: "no-cache" }); // never an old copy
        if (!response.ok) throw new Error(`schedule: ${response.status}`);
        const next = (await response.json()) as ScheduleAnswer;
        if (cancelled) return;
        setOffline(false);
        const keep = mergeAnswer(readSchedule(city), next);
        writeSchedule(keep, city);
        setStored(keep);
        setLast(rememberHours(keep, city));
      } catch {
        if (!cancelled) setOffline(true);
      }
    };
    const stop = refreshWhileShown(() => void load(), REFRESH_MS);
    return () => {
      cancelled = true;
      stop();
    };
  }, [date, city, enabled]);

  // At midnight the stored tomorrow becomes today, even before the next fetch.
  const answer = useMemo(() => rollToDate(stored, date), [stored, date]);
  const { groups, hoursDate, updatedAt } = useMemo(
    () => hoursForToday(answer, last, date), [answer, last, date]);
  const tomorrow: Groups = useMemo(() => tomorrowGroups(stored, date), [stored, date]);
  return { answer, groups, hoursDate, updatedAt, tomorrow, offline, today: date };
}
