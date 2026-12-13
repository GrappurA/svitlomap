import { kyivDate, type ScheduleAnswer } from "@svitlomap/shared";
import { useEffect, useState } from "react";
import type { Groups } from "../app/contracts.ts";
import { readSchedule, writeSchedule } from "./schedule-store.ts";

const REFRESH_MS = 5 * 60 * 1000;

export function useSchedule(now: Date) {
  const [answer, setAnswer] = useState<ScheduleAnswer | null>(readSchedule);
  const [offline, setOffline] = useState(false);
  const date = kyivDate(now);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch("/api/schedule");
        if (!response.ok) throw new Error(`schedule: ${response.status}`);
        const next = (await response.json()) as ScheduleAnswer;
        if (cancelled) return;
        setOffline(false);
        // An answer without a schedule must not erase the one already held for that day.
        const held = readSchedule();
        const keep = !next.groups && held?.date === next.date && held.groups ? held : next;
        writeSchedule(keep);
        setAnswer(keep);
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

  const groups: Groups = answer?.date === date ? answer.groups : null;
  return { answer, groups, offline };
}
