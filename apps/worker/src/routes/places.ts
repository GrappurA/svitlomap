import { findPlaces } from "../db/places.ts";
import type { Env } from "../env.ts";
import { parseBbox } from "../http/params.ts";
import { cacheFor, error, json, MAX_AGE } from "../http/responses.ts";

export async function getPlaces(params: URLSearchParams, env: Env): Promise<Response> {
  const bbox = parseBbox(params.get("bbox"));
  if (!bbox) return error(400, "bbox must be minLon,minLat,maxLon,maxLat");
  return json(await findPlaces(env.DB, bbox), 200, cacheFor(MAX_AGE.lists));
}
