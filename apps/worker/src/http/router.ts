import type { Env } from "../env.ts";
import { getPushKey, postAlert, postAlertOff } from "../routes/alerts.ts";
import { postFeedback } from "../routes/feedback.ts";
import { getAddress } from "../routes/address.ts";
import { postPlace } from "../routes/places.ts";
import { getReports, postReport } from "../routes/reports.ts";
import { getSchedule } from "../routes/schedule.ts";
import { getHouses } from "../routes/houses.ts";
import { getOutages, postOutages } from "../routes/outages.ts";
import { getGav } from "../routes/gav.ts";
import { serveAppPage } from "./app-page.ts";
import type { Background } from "./background.ts";
import { serveDataFile } from "./data-files.ts";
import { cachedAnswer, cacheKey, forget, keep } from "./edge-cache.ts";
import { overLimit } from "./read-limit.ts";
import { error } from "./responses.ts";

type GetRoute = (params: URLSearchParams, env: Env, now: Date) => Promise<Response>;
type PostRoute = (
  request: Request, env: Env, now: Date, background?: Background,
) => Promise<Response>;
/**
 * `params`: the query parameters the GET reads, the only ones in its cache key.
 * `uncapped`: never refused by the per-IP cap. `drops`: a 201 POST forgets this GET's cached answer.
 */
interface Route {
  GET?: GetRoute; POST?: PostRoute; params?: readonly string[]; uncapped?: boolean; drops?: string;
}

const ROUTES = new Map<string, Route>([
  ["/api/feedback", { POST: postFeedback }],
  ["/api/address", { GET: getAddress, params: ["street", "house", "city"] }],
  ["/api/houses", { GET: getHouses, params: ["street", "city"] }],
  ["/api/places", { POST: postPlace, drops: "/api/reports" }],
  ["/api/schedule", { GET: getSchedule, params: ["city"] }],
  ["/api/gav", { GET: getGav, params: ["city"] }],
  ["/api/outages", { GET: getOutages, POST: postOutages, params: ["city"] }],
  ["/api/reports", { GET: getReports, POST: postReport, drops: "/api/reports" }],
  ["/api/push-key", { GET: getPushKey }],
  ["/api/alerts", { POST: postAlert }],
  ["/api/alerts/off", { POST: postAlertOff, uncapped: true }],
]);

function allowed(route: Route): string {
  return (["GET", "POST"] as const).filter((method) => route[method]).join(", ");
}

/**
 * Without `background` (as in most tests) nothing runs after the answer and nothing is cached.
 * Cached GET answers skip the per-IP cap: they cost no D1 reads.
 */
export async function handleRequest(
  request: Request, env: Env, now: Date, background?: Background,
): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/data/")) return serveDataFile(request, env.ASSETS);
  const route = ROUTES.get(url.pathname);
  if (!route) return serveAppPage(request, env.ASSETS);
  try {
    // Only the path is ever logged: query strings and bodies may hold positions.
    if (request.method === "GET" && route.GET) {
      const key = cacheKey(url, route.params ?? []);
      const kept = await cachedAnswer(background?.cache, key, now);
      if (kept) return kept;
      const refused = await overLimit(env.READ_LIMIT, request, "get");
      if (refused) return refused;
      const answer = await route.GET(url.searchParams, env, now);
      return keep(background?.cache, key, answer, now, background?.waitUntil);
    }
    if (request.method === "POST" && route.POST) {
      const refused = route.uncapped ? null : await overLimit(env.READ_LIMIT, request, "post");
      if (refused) return refused;
      const answer = await route.POST(request, env, now, background);
      if (answer.status === 201 && route.drops) {
        forget(background?.cache, cacheKey(new URL(route.drops, url), []), background?.waitUntil);
      }
      return answer;
    }
    return error(405, "method not allowed", { allow: allowed(route) });
  } catch (cause) {
    console.error(url.pathname, cause);
    return error(500, "internal error");
  }
}
