import { REPORT_LIMITS } from "@svitlomap/shared";
import type { Env } from "../env.ts";
import { readJson } from "../http/body.ts";
import { json, NO_STORE, refuse } from "../http/responses.ts";
import { acceptPlace } from "../places/accept.ts";
import { parsePlaceRequest } from "../places/validate.ts";
import { writerKeys } from "../reports/keys.ts";

/** POST /api/places: 201 with the MapPlace, or {error: ReportError}. */
export async function postPlace(request: Request, env: Env, now: Date): Promise<Response> {
  const body = await readJson(request, REPORT_LIMITS.maxBodyBytes);
  if (!body.ok) return refuse(body.reason);
  const parsed = parsePlaceRequest(body.value);
  if (typeof parsed === "string") return refuse(parsed);
  const keys = await writerKeys(env.DB, request, parsed.device, now);
  const accepted = await acceptPlace(env.DB, parsed, keys, now);
  return typeof accepted === "string" ? refuse(accepted) : json(accepted, 201, NO_STORE);
}
