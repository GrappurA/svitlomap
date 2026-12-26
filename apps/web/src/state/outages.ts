// Outages by address from the power company (GET /api/outages), for the cities that have a list.
// Not kept on the phone: an old one would show a repaired house as off.
import { noticesFresh, OUTAGE_CITIES, type OutageNotice, type OutagesAnswer } from "@svitlomap/shared";
import { createContext, useEffect, useMemo, useState } from "react";
import { refreshWhileShown } from "./refresh-while-shown.ts";

const REFRESH_MS = 5 * 60 * 1000;

/** Every notice still fresh; empty also when nothing is known. */
export const OutagesContext = createContext<readonly OutageNotice[]>([]);

export function readOutages(value: unknown): OutagesAnswer | null {
  const { fetchedAt, notices } = (value ?? {}) as Partial<OutagesAnswer>;
  if (!Array.isArray(notices) || (fetchedAt !== null && typeof fetchedAt !== "string")) return null;
  return { fetchedAt, notices: notices.filter((one) => one && Array.isArray(one.points)) };
}

export function useOutages(now: Date, needed: ReadonlySet<string>): readonly OutageNotice[] {
  const [answers, setAnswers] = useState<Readonly<Record<string, OutagesAnswer>>>({});
  const cities = OUTAGE_CITIES.filter((city) => needed.has(city)).join();

  useEffect(() => {
    if (!cities) return;
    let cancelled = false;
    const load = async (city: string) => {
      try {
        const response = await fetch(`/api/outages?city=${city}`, { cache: "no-cache" });
        const next = response.ok ? readOutages(await response.json()) : null;
        const notices = next?.notices.map((one) => ({ ...one, city })) ?? [];
        if (next && !cancelled) setAnswers((held) => ({ ...held, [city]: { ...next, notices } }));
      } catch {
        // The held answer stays until it is an hour old.
      }
    };
    const stop = refreshWhileShown(() => cities.split(",").forEach((city) => void load(city)), REFRESH_MS);
    return () => {
      cancelled = true;
      stop();
    };
  }, [cities]);

  const fresh = Object.values(answers).filter((one) => noticesFresh(one.fetchedAt, now));
  const key = fresh.map((one) => one.fetchedAt).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` changes with the content
  return useMemo(() => fresh.flatMap((one) => one.notices), [key]);
}
