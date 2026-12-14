import { runCron } from "./cron.ts";
import type { Env } from "./env.ts";
import { handleRequest } from "./http/router.ts";

export default {
  fetch(request, env) {
    return handleRequest(request, env, new Date());
  },
  async scheduled(_controller, env) {
    await runCron(env.DB, fetch, new Date());
  },
} satisfies ExportedHandler<Env>;
