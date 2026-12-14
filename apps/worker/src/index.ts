import { runCron } from "./cron.ts";
import type { Env } from "./env.ts";
import { handleRequest } from "./http/router.ts";

export default {
  fetch(request, env, ctx) {
    const background = { waitUntil: (promise: Promise<unknown>) => ctx.waitUntil(promise), fetch };
    return handleRequest(request, env, new Date(), background);
  },
  async scheduled(_controller, env) {
    await runCron(env.DB, fetch, new Date());
  },
} satisfies ExportedHandler<Env>;
