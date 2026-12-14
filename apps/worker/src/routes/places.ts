import { REPORT_LIMITS } from "@svitlomap/shared";
import { findPlaces } from "../db/places.ts";
import type { Env } from "../env.ts";
import { readJson } from "../http/body.ts";
import { parseBbox } from "../http/params.ts";
import { cacheFor, error, json, MAX_AGE, NO_STORE, refuse } from "../http/responses.ts";
import { acceptPlace } from "../places/accept.ts";
import { parsePlaceRequest } from "../places/validate.ts";
import { writerKeys } from "../reports/keys.ts";

export async function getPlaces(params: URLSearchParams, env: Env): Promise<Response> {
  const bbox = parseBbox(params.get("bbox"));
  if (!bbox) return error(400, "bbox must be minLon,minLat,maxLon,maxLat");
  return json(await findPlaces(env.DB, bbox), 200, cacheFor(MAX_AGE.lists));
}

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
