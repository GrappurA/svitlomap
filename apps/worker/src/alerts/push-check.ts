// Audit fix F3 (docs/audit-fixes-f3-f5-plan.md): a push address the server has not stored yet gets
// one short push before its alert is stored. A made-up address on a real push host is refused there
// (404 or 410), so it never takes one of the 500 places. Phones must show every push, so the user
// sees «Сповіщення увімкнено» once (public/push-handler.js).
import type { WelcomeMessage } from "@svitlomap/shared";
import type { Env } from "../env.ts";
import { type Fetcher, sendPush, type Subscription } from "../push/send.ts";
import { loadVapid } from "../push/vapid.ts";

const TIMEOUT_MS = 5_000;
const TTL_S = 60;
const WELCOME: WelcomeMessage = { type: "welcome" };

/** True when the test push was taken by the push service. */
export type PushCheck = (subscription: Subscription) => Promise<boolean>;

/** Whether any stored alert already uses this address (the app re-sends alerts to keep them). */
export async function endpointStored(db: D1Database, endpoint: string): Promise<boolean> {
  const row = await db.prepare("SELECT 1 AS found FROM alerts WHERE endpoint = ? LIMIT 1")
    .bind(endpoint).first<{ found: number }>();
  return row !== null;
}

export function pushCheck(env: Env, fetcher: Fetcher, now: Date): PushCheck {
  return async (subscription) => {
    const vapid = await loadVapid(env);
    if (!vapid) return false;
    return await sendPush(fetcher, vapid, subscription, WELCOME, now, TTL_S, TIMEOUT_MS) === "sent";
  };
}
