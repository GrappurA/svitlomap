// Audit fix F3: the owner gets one email a Kyiv day once ALERT_LIMITS.ownerEmailAt alerts are
// stored, before the 500 cap turns new ones away. The day is kept in city_fetch_state under the
// row "alerts_cap" (only alarm_day is used); claiming it first makes two sign-ups send one email.
import { ALERT_LIMITS, kyivDate } from "@svitlomap/shared";
import type { Env } from "../env.ts";
import { SENDER } from "../feedback/email.ts";

export const CAP_ROW = "alerts_cap";

export function capEmail(total: number, to: string) {
  return {
    to,
    from: SENDER,
    subject: "SvitloMap: майже вичерпано ліміт сповіщень",
    text: `Збережено ${total} сповіщень з ${ALERT_LIMITS.totalAlerts}. ` +
      "Коли ліміт вичерпається, нові адреси не зможуть увімкнути сповіщення.\n",
  };
}

/** Never throws: it runs after the answer. */
export async function checkAlertCap(env: Env, now: Date): Promise<void> {
  try {
    if (!env.EMAIL || !env.FEEDBACK_TO) return;
    const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM alerts").first<{ total: number }>();
    const total = row?.total ?? 0;
    if (total < ALERT_LIMITS.ownerEmailAt) return;
    const day = kyivDate(now);
    const claimed = await env.DB
      .prepare(
        `INSERT INTO city_fetch_state (city, alarm_day) VALUES (?1, ?2)
         ON CONFLICT (city) DO UPDATE SET alarm_day = ?2 WHERE alarm_day IS NOT ?2
         RETURNING 1 AS claimed`,
      )
      .bind(CAP_ROW, day)
      .first();
    if (claimed) await env.EMAIL.send(capEmail(total, env.FEEDBACK_TO));
  } catch (cause) {
    console.error("alert cap email failed:", cause instanceof Error ? cause.name : "unknown");
  }
}
