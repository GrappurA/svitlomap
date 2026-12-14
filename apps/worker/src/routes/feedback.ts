import { FEEDBACK_LIMITS } from "@svitlomap/shared";
import type { Env } from "../env.ts";
import { acceptFeedback } from "../feedback/accept.ts";
import { parseFeedbackRequest } from "../feedback/validate.ts";
import { readJson } from "../http/body.ts";
import { json, NO_STORE, refuse } from "../http/responses.ts";
import { writerKeys } from "../reports/keys.ts";

/** POST /api/feedback: 201 {ok: true}, or {error: ReportError}. */
export async function postFeedback(request: Request, env: Env, now: Date): Promise<Response> {
  const body = await readJson(request, FEEDBACK_LIMITS.maxBodyBytes);
  if (!body.ok) return refuse(body.reason);
  const parsed = parseFeedbackRequest(body.value);
  if (typeof parsed === "string") return refuse(parsed);
  const keys = await writerKeys(env.DB, request, parsed.device, now);
  const refused = await acceptFeedback(env.DB, parsed, keys, now);
  return refused ? refuse(refused) : json({ ok: true }, 201, NO_STORE);
}
