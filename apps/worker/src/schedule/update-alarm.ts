// Lviv: counts failed schedule runs in a row (table city_fetch_state, row "lviv") and emails the owner
// after an hour of them, at most once a Kyiv day (rules: schedule/alarm.ts). It never throws, so
// the schedule pushes after it always run.
import { kyivDate } from "@svitlomap/shared";
import { loadCityFetchState, saveCityFetchState } from "../db/city-fetch-state.ts";
import { loadLastSuccess } from "../db/fetch-state.ts";
import type { Env } from "../env.ts";
import { SENDER } from "../feedback/email.ts";
import { afterRun, alarmDue, kyivTime } from "./alarm.ts";
import type { RunOutcome } from "./update.ts";

const CITY = "lviv";

export function lvivAlarmEmail(
  failCount: number, failingSince: string | null, reason: string, lastGood: string | null, to: string,
) {
  return {
    to,
    from: SENDER,
    subject: "SvitloMap: ЛОЕ не оновлює графіки",
    text: `Графіки Львова не оновлюються з ${kyivTime(failingSince)} (Київ), ` +
      `${failCount} спроб поспіль.\nПричина: ${reason}\n` +
      `Останнє успішне читання: ${kyivTime(lastGood)}.\n` +
      "Користувачі бачать останній графік (до 3 днів, з червоною смугою).\n",
  };
}

export async function trackLvivRun(env: Env, outcome: RunOutcome, now: Date): Promise<void> {
  try {
    if (outcome.status === "neutral") return;
    const at = now.toISOString();
    const prev = await loadCityFetchState(env.DB, CITY);
    const ok = outcome.status === "good";
    if (ok && prev.failCount === 0 && prev.failingSince === null) return; // the usual run: no write
    const state = afterRun(prev, ok, at);
    const reason = outcome.status === "failed" ? outcome.reason : null;
    if (reason !== null && alarmDue(state, now) && env.EMAIL && env.FEEDBACK_TO) {
      try {
        const lastGood = await loadLastSuccess(env.DB);
        await env.EMAIL.send(
          lvivAlarmEmail(state.failCount, state.failingSince, reason, lastGood, env.FEEDBACK_TO));
        state.alarmDay = kyivDate(now);
      } catch (cause) {
        console.error("lviv alarm email failed:", cause instanceof Error ? cause.name : "unknown");
      }
    }
    await saveCityFetchState(env.DB, CITY, at, reason, state);
  } catch (cause) {
    console.error("lviv alarm counter failed:", cause instanceof Error ? cause.name : "unknown");
  }
}
