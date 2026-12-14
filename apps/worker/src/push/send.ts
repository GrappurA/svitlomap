// One web push request. Never logs the endpoint or keys: they identify a phone.
import { fromBase64url, utf8 } from "./base64url.ts";
import { encryptPayload } from "./encrypt.ts";
import { pushEndpoint } from "./endpoint.ts";
import { type Vapid, vapidHeader } from "./vapid.ts";
import type { Fetcher } from "../schedule/loe-client.ts";

export type { Fetcher };

export interface Subscription { endpoint: string; p256dh: string; auth: string }

/**
 * "gone": the push service says the subscription no longer exists. "failed": worth trying again
 * (timeout, 429, 5xx). "refused": any other answer, which a retry would only repeat.
 */
export type PushResult = "sent" | "gone" | "failed" | "refused";

const RETURN_TTL_S = 2 * 60 * 60; // a return message is useless much later
const TIMEOUT_MS = 10_000;

/** `ttlS`: how long the push service may hold the message; return alerts use the default. */
export async function sendPush(
  fetcher: Fetcher, vapid: Vapid, subscription: Subscription, payload: unknown, now: Date,
  ttlS = RETURN_TTL_S,
): Promise<PushResult> {
  // Checked again here, so a stored row can never make the Worker fetch any other URL.
  const endpoint = pushEndpoint(subscription.endpoint);
  const publicKey = fromBase64url(subscription.p256dh);
  const auth = fromBase64url(subscription.auth);
  if (!endpoint || !publicKey || auth?.byteLength !== 16) return "gone";

  try {
    const body = await encryptPayload(utf8(JSON.stringify(payload)), { publicKey, auth });
    const response = await fetcher(endpoint, {
      method: "POST",
      headers: {
        authorization: await vapidHeader(vapid, endpoint, now),
        "content-encoding": "aes128gcm",
        "content-type": "application/octet-stream",
        ttl: String(Math.max(0, Math.round(ttlS))),
        urgency: "high",
      },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await response.body?.cancel();
    if (response.status === 404 || response.status === 410) return "gone";
    if (response.ok) return "sent";
    console.error("push refused", response.status);
    return response.status === 429 || response.status >= 500 ? "failed" : "refused";
  } catch (cause) {
    console.error("push failed", cause instanceof Error ? cause.name : "error");
    return "failed";
  }
}
