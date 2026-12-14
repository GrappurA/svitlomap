import type { Env } from "../env.ts";
import { getPushKey, postAlert, postAlertOff } from "../routes/alerts.ts";
import { postFeedback } from "../routes/feedback.ts";
import { getAddress } from "../routes/address.ts";
import { getPlaces, postPlace } from "../routes/places.ts";
import { getReports, postReport } from "../routes/reports.ts";
import { getSchedule } from "../routes/schedule.ts";
import { getHouses } from "../routes/houses.ts";
import { getStreets } from "../routes/streets.ts";
import type { Background } from "./background.ts";
import { error } from "./responses.ts";

type GetRoute = (params: URLSearchParams, env: Env, now: Date) => Promise<Response>;
type PostRoute = (
  request: Request, env: Env, now: Date, background?: Background,
) => Promise<Response>;
interface Route { GET?: GetRoute; POST?: PostRoute }

const ROUTES = new Map<string, Route>([
  ["/api/feedback", { POST: postFeedback }],
  ["/api/streets", { GET: getStreets }],
  ["/api/address", { GET: getAddress }],
  ["/api/houses", { GET: getHouses }],
  ["/api/places", { GET: getPlaces, POST: postPlace }],
  ["/api/schedule", { GET: getSchedule }],
  ["/api/reports", { GET: getReports, POST: postReport }],
  ["/api/push-key", { GET: getPushKey }],
  ["/api/alerts", { POST: postAlert }],
  ["/api/alerts/off", { POST: postAlertOff }],
]);

function allowed(route: Route): string {
  return Object.keys(route).join(", ");
}

/** Without `background` (as in most tests) nothing runs after the answer. */
export async function handleRequest(
  request: Request, env: Env, now: Date, background?: Background,
): Promise<Response> {
  const url = new URL(request.url);
  const route = ROUTES.get(url.pathname);
  if (!route) return error(404, "not found");
  try {
    // Only the path is ever logged: query strings and bodies may hold positions.
    if (request.method === "GET" && route.GET) return await route.GET(url.searchParams, env, now);
    if (request.method === "POST" && route.POST) {
      return await route.POST(request, env, now, background);
    }
    return error(405, "method not allowed", { allow: allowed(route) });
  } catch (cause) {
    console.error(url.pathname, cause);
    return error(500, "internal error");
  }
}
