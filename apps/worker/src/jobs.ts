// What the queue carries: groups of pushes, or a named job that needs a run of its own.
import type { Env } from "./env.ts";
import { deliverPushes } from "./push/deliver.ts";
import type { PushGroup } from "./push/queue.ts";
import type { Fetcher } from "./schedule/loe-client.ts";
import { updateVoeOutages } from "./voe/outages-job.ts";

export interface OutagesJob { job: "voe-outages" }
export type QueueBody = PushGroup | OutagesJob;

export async function runQueued(env: Env, fetcher: Fetcher, body: QueueBody, now: Date): Promise<void> {
  if (Array.isArray(body)) return deliverPushes(env, fetcher, body, now);
  if (body.job === "voe-outages") return updateVoeOutages(env.DB, fetcher, now);
}

/** Queues the job; where there is no queue (tests) it is only skipped. Never throws. */
export async function queueOutages(env: Env): Promise<void> {
  try {
    await env.PUSHES?.send({ job: "voe-outages" });
  } catch (cause) {
    console.error("voe outages not queued", cause instanceof Error ? cause.message : "error");
  }
}
