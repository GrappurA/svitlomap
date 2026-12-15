import { FEEDBACK_LIMITS } from "@svitlomap/shared";
import type { Env } from "../env.ts";
import { acceptFeedback } from "../feedback/accept.ts";
import { emailFeedback } from "../feedback/notify.ts";
import { parseFeedbackRequest } from "../feedback/validate.ts";
import type { Background } from "../http/background.ts";
import { readJson } from "../http/body.ts";
import { json, NO_STORE, refuse } from "../http/responses.ts";
import { writerKeys } from "../reports/keys.ts";

/**
 * POST /api/feedback: 201 {ok: true}, or {error: ReportError}. A stored message is then emailed
 * to the owner in the background, so the answer never waits for it.
 */
export async function postFeedback(
  request: Request, env: Env, now: Date, background?: Background,
): Promise<Response> {
  const body = await readJson(request, FEEDBACK_LIMITS.maxBodyBytes);
  if (!body.ok) return refuse(body.reason);
  const parsed = parseFeedbackRequest(body.value);
  if (typeof parsed === "string") return refuse(parsed);
  const keys = await writerKeys(env.DB, request, parsed.device, now);
  const refused = await acceptFeedback(env.DB, parsed, keys, now);
  if (refused) return refuse(refused);
  background?.waitUntil(emailFeedback(env, parsed, now));
  return json({ ok: true }, 201, NO_STORE);
}
