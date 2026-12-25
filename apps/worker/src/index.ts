import { runCron } from "./cron.ts";
import type { Env } from "./env.ts";
import { handleRequest } from "./http/router.ts";
import { deliverPushes } from "./push/deliver.ts";
import type { PushGroup } from "./push/queue.ts";

// The type check also sees the DOM's CacheStorage, which has no `default`; workerd's has.
const edgeCache = () => (caches as unknown as { default: Cache }).default;

export default {
  fetch(request, env, ctx) {
    const background = {
      waitUntil: (promise: Promise<unknown>) => ctx.waitUntil(promise), fetch, cache: edgeCache(),
    };
    return handleRequest(request, env, new Date(), background);
  },
  async scheduled(controller, env) {
    await runCron(env, fetch, new Date(), controller.cron, new Date(controller.scheduledTime));
  },
  async queue(batch, env) {
    for (const { body } of batch.messages) await deliverPushes(env, fetch, body, new Date());
  },
} satisfies ExportedHandler<Env, PushGroup>;
