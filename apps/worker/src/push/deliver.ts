// Sends claimed pushes and records how each went. Runs once per queued group, or straight away
// where there is no queue. Logs no endpoint, key or line.
import { deleteEndpointStatements } from "../db/alerts.ts";
import { heldClaims, settleStatements, undoStatements } from "../db/push-claims.ts";
import type { Env } from "../env.ts";
import type { PushJob } from "./job.ts";
import { type Fetcher, type PushResult, sendPush } from "./send.ts";
import { sendAll } from "./send-all.ts";
import { loadVapid } from "./vapid.ts";

const MIN_TTL_S = 60;

/**
 * Sends the pushes whose claim is still held and whose time has not passed. Throws only before
 * anything is sent, so the queue may safely deliver the group again.
 */
export async function deliverPushes(
  env: Env, fetcher: Fetcher, jobs: readonly PushJob[], now: Date,
): Promise<void> {
  const current = jobs.filter((job) => job.expiresAt > now.getTime());
  const held = await heldClaims(env.DB, current.map((job) => job.claim));
  const sending = current.filter((_, index) => held[index]);
  if (!sending.length) return;

  const vapid = await loadVapid(env);
  const results: PushResult[] = vapid
    ? await sendAll(sending, (job) => sendPush(fetcher, vapid, job.subscription, job.payload, now,
        Math.max(MIN_TTL_S, (job.expiresAt - now.getTime()) / 1000)))
    : sending.map(() => "failed"); // the key cannot be read

  const gone = new Set<string>();
  const statements = sending.flatMap((job, index) => {
    // A failed push is retried later; a gone subscription loses all its alerts.
    if (results[index] === "failed") return undoStatements(env.DB, job.claim);
    if (results[index] === "gone") gone.add(job.subscription.endpoint);
    return settleStatements(env.DB, job.claim);
  });
  statements.push(...[...gone].flatMap((endpoint) => deleteEndpointStatements(env.DB, endpoint)));
  try {
    await env.DB.batch(statements);
  } catch (cause) {
    // Not thrown: the pushes are out, and a second delivery would send them again.
    console.error("push results not stored", cause instanceof Error ? cause.message : "error");
  }
}
