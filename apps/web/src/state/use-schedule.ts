import { kyivDate, type ScheduleAnswer } from "@svitlomap/shared";
import { useEffect, useMemo, useState } from "react";
import type { Groups } from "../app/contracts.ts";
import { mergeAnswer, rollToDate, tomorrowGroups } from "./schedule-roll.ts";
import { readSchedule, writeSchedule } from "./schedule-store.ts";

const REFRESH_MS = 5 * 60 * 1000;

export function useSchedule(now: Date) {
  const [stored, setStored] = useState<ScheduleAnswer | null>(readSchedule);
  const [offline, setOffline] = useState(false);
  const date = kyivDate(now);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch("/api/schedule", { cache: "no-cache" }); // never an old copy
        if (!response.ok) throw new Error(`schedule: ${response.status}`);
        const next = (await response.json()) as ScheduleAnswer;
        if (cancelled) return;
        setOffline(false);
        const keep = mergeAnswer(readSchedule(), next);
        writeSchedule(keep);
        setStored(keep);
      } catch {
        if (!cancelled) setOffline(true);
      }
    };
    void load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener("online", load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("online", load);
    };
  }, [date]);

  // At midnight the stored tomorrow becomes today, even before the next fetch.
  const answer = useMemo(() => rollToDate(stored, date), [stored, date]);
  const groups: Groups = answer?.date === date ? answer.groups : null;
  const tomorrow: Groups = useMemo(() => tomorrowGroups(stored, date), [stored, date]);
  return { answer, groups, tomorrow, offline };
}
