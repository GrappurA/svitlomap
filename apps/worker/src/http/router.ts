import type { Env } from "../env.ts";
import { getAddress } from "../routes/address.ts";
import { getPlaces } from "../routes/places.ts";
import { getSchedule } from "../routes/schedule.ts";
import { getStreets } from "../routes/streets.ts";
import { error } from "./responses.ts";

type Route = (params: URLSearchParams, env: Env, now: Date) => Promise<Response>;

const ROUTES = new Map<string, Route>([
  ["/api/streets", getStreets],
  ["/api/address", getAddress],
  ["/api/places", getPlaces],
  ["/api/schedule", getSchedule],
]);

export async function handleRequest(request: Request, env: Env, now: Date): Promise<Response> {
  const url = new URL(request.url);
  const route = ROUTES.get(url.pathname);
  if (!route) return error(404, "not found");
  if (request.method !== "GET") return error(405, "method not allowed", { allow: "GET" });
  try {
    return await route(url.searchParams, env, now);
  } catch (cause) {
    console.error(url.pathname, cause);
    return error(500, "internal error");
  }
}
