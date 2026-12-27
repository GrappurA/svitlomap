// Lviv: counts failed schedule runs in a row (table city_fetch_state, row "lviv") and emails the owner
// after an hour of them (rules: schedule/alarm.ts). A fault: at most once a Kyiv day. An empty page
// from LOE: once for the whole run of empty days. A change between the two starts a new count.
// It never throws, so the schedule pushes after it always run.
import { kyivDate } from "@svitlomap/shared";
import { loadCityFetchState, saveCityFetchState } from "../db/city-fetch-state.ts";
import { loadLastSuccess } from "../db/fetch-state.ts";
import type { Env } from "../env.ts";
import { SENDER } from "../feedback/email.ts";
import { afterRun, alarmDue, emptyAlarmDue, kyivTime } from "./alarm.ts";
import { EMPTY_REASON, type RunOutcome } from "./update.ts";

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

export function lvivEmptyEmail(
  failCount: number, failingSince: string | null, lastGood: string | null, to: string,
) {
  return {
    to,
    from: SENDER,
    subject: "SvitloMap: ЛОЕ не опублікувало графік",
    text: `Сторінка графіка ЛОЕ на сьогодні порожня з ${kyivTime(failingSince)} (Київ), ` +
      `${failCount} спроб поспіль.\nНаш читач працює і перевіряє сторінку кожні 10 хвилин.\n` +
      `Останнє успішне читання: ${kyivTime(lastGood)}.\n` +
      "Якщо графіка на сьогодні немає з раніше, користувачі бачать «ЛОЕ не опублікувало графік " +
      "на сьогодні», а збережений графік (до 3 днів) лишається з червоною смугою.\n" +
      "Наступні порожні дні окремих листів не дадуть.\n",
  };
}

export async function trackLvivRun(env: Env, outcome: RunOutcome, now: Date): Promise<void> {
  try {
    if (outcome.status === "neutral") return;
    const at = now.toISOString();
    const prev = await loadCityFetchState(env.DB, CITY);
    const ok = outcome.status === "good";
    if (ok && prev.failCount === 0 && prev.failingSince === null) return; // the usual run: no write
    const reason = outcome.status === "failed" ? outcome.reason : null;
    const empty = reason === EMPTY_REASON;
    const wasEmpty = prev.failingSince !== null && prev.lastError === EMPTY_REASON;
    // Into or out of a run of empty pages: a new count, and its email is still to be sent.
    const restart = empty !== wasEmpty;
    const state = afterRun(
      restart ? { ...prev, failCount: 0, failingSince: null, alarmDay: null } : prev, ok, at);
    const due = empty ? emptyAlarmDue(state) : reason !== null && alarmDue(state, now);
    if (reason !== null && due && env.EMAIL && env.FEEDBACK_TO) {
      try {
        const lastGood = await loadLastSuccess(env.DB);
        await env.EMAIL.send(empty
          ? lvivEmptyEmail(state.failCount, state.failingSince, lastGood, env.FEEDBACK_TO)
          : lvivAlarmEmail(state.failCount, state.failingSince, reason, lastGood, env.FEEDBACK_TO));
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
