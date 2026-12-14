// POST /api/places. Answers 201 with the place or {error: ReportError}.
import type { MapPlace, PlaceRequest, ReportError } from "@svitlomap/shared";
import { readRefusal } from "./report-api.ts";
import { parsePlace } from "./report-feed.ts";

export type PostPlaceResult =
  | { ok: true; place: MapPlace }
  | { ok: false; problem: ReportError | "offline" | "failed" };

export async function postPlace(request: PlaceRequest): Promise<PostPlaceResult> {
  let response: Response;
  try {
    response = await fetch("/api/places", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      cache: "no-store",
    });
  } catch {
    return { ok: false, problem: "offline" };
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.status !== 201) return { ok: false, problem: readRefusal(body) };
  const place = parsePlace(body);
  return place ? { ok: true, place } : { ok: false, problem: "failed" };
}
