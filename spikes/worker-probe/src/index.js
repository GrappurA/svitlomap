// Throwaway Phase 0 probe. Delete the deployed Worker after the test.
import { probeLoe } from "./loe.js";
import { sendTestPush } from "./push.js";
import { page, serviceWorker } from "./page.js";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/loe") return Response.json(await probeLoe());
    if (pathname === "/push" && request.method === "POST") {
      return Response.json(await sendTestPush(await request.json(), env));
    }
    if (pathname === "/sw.js") {
      return new Response(serviceWorker, { headers: { "content-type": "text/javascript" } });
    }
    return new Response(page(env.VAPID_PUBLIC_KEY), {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  },

  async scheduled() {
    console.log(JSON.stringify(await probeLoe()));
  },
};
