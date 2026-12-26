// The ГАВ warning of the open city (GET /api/gav). Not kept on the phone: an old one would warn of
// cuts long over.
import { GAV_CHANNELS, GAV_FRESH_MS, type GavAlert, type GavAnswer } from "@svitlomap/shared";
import { useEffect, useState } from "react";
import { refreshWhileShown } from "./refresh-while-shown.ts";

const REFRESH_MS = 5 * 60 * 1000;

export function readGav(value: unknown): GavAnswer | null {
  const { fetchedAt, alerts } = (value ?? {}) as Partial<GavAnswer>;
  if (!Array.isArray(alerts) || (fetchedAt !== null && typeof fetchedAt !== "string")) return null;
  return { fetchedAt, alerts: alerts.filter((one) => one && typeof one.since === "string") };
}

/** What may still be said: from a copy under an hour old, and not expired. */
export function liveAlerts(answer: GavAnswer | undefined, now: Date): GavAlert[] {
  if (!answer?.fetchedAt || now.getTime() - Date.parse(answer.fetchedAt) >= GAV_FRESH_MS) return [];
  return answer.alerts.filter((one) => now.getTime() < Date.parse(one.expiresAt));
}

export function useGav(now: Date, city: string): GavAlert[] {
  const [answers, setAnswers] = useState<Readonly<Record<string, GavAnswer>>>({});

  useEffect(() => {
    if (!Object.hasOwn(GAV_CHANNELS, city)) return;
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(`/api/gav?city=${city}`, { cache: "no-cache" });
        const next = response.ok ? readGav(await response.json()) : null;
        if (next && !cancelled) setAnswers((held) => ({ ...held, [city]: next }));
      } catch {
        // The held answer stays until it is an hour old.
      }
    };
    const stop = refreshWhileShown(() => void load(), REFRESH_MS);
    return () => {
      cancelled = true;
      stop();
    };
  }, [city]);

  return liveAlerts(answers[city], now);
}
