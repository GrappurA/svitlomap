// Hands claimed pushes to the queue in small groups. Each group is sent by a run of its own, with
// its own CPU time and outgoing requests (docs/cron-cpu-plan.md).
import { undoStatements } from "../db/push-claims.ts";
import type { Env } from "../env.ts";
import { deliverPushes } from "./deliver.ts";
import type { PushJob } from "./job.ts";
import type { Fetcher } from "./send.ts";

/** Encrypting a push takes about 1 ms, and a free run has 10. */
export const PUSHES_PER_GROUP = 5;
/** Groups per call: Cloudflare takes at most 256 KB, and a group stays well under 20 KB. */
const GROUPS_PER_CALL = 10;

export type PushGroup = PushJob[];

function chunks<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, n) =>
    items.slice(n * size, (n + 1) * size));
}

/** Queues the pushes, or sends them now where there is no queue (tests). */
export async function dispatchPushes(
  env: Env, fetcher: Fetcher, jobs: readonly PushJob[], now: Date,
): Promise<void> {
  if (!jobs.length) return;
  const queue = env.PUSHES;
  if (!queue) return deliverPushes(env, fetcher, jobs, now);
  for (const groups of chunks(chunks(jobs, PUSHES_PER_GROUP), GROUPS_PER_CALL)) {
    try {
      await queue.sendBatch(groups.map((body) => ({ body })));
    } catch (cause) {
      // If the groups did get in, the undone claims keep them from being sent.
      console.error("pushes not queued", cause instanceof Error ? cause.message : "error");
      await env.DB.batch(groups.flat().flatMap((job) => undoStatements(env.DB, job.claim)));
    }
  }
}
