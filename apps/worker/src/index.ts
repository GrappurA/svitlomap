import type { Env } from "./env.ts";
import { handleRequest } from "./http/router.ts";
import { updateSchedules } from "./schedule/update.ts";

export default {
  fetch(request, env) {
    return handleRequest(request, env, new Date());
  },
  async scheduled(_controller, env) {
    await updateSchedules(env.DB, fetch, new Date());
  },
} satisfies ExportedHandler<Env>;
