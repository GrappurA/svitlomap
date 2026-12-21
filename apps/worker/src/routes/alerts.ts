import type { PushKeyAnswer } from "@svitlomap/shared";
import { acceptAlert, removeAlert } from "../alerts/accept.ts";
import { checkAlertCap } from "../alerts/cap-alarm.ts";
import { pushCheck } from "../alerts/push-check.ts";
import { ALERT_BODY_BYTES, parseAlertOffRequest, parseAlertRequest } from "../alerts/validate.ts";
import type { Env } from "../env.ts";
import type { Background } from "../http/background.ts";
import { readJson } from "../http/body.ts";
import { error, json, NO_STORE, refuse } from "../http/responses.ts";
import { publicVapidKey } from "../push/vapid.ts";
import { writerKeys } from "../reports/keys.ts";

/** GET /api/push-key: the key browsers subscribe with, or null when alerts are off. */
export async function getPushKey(_params: URLSearchParams, env: Env): Promise<Response> {
  const answer: PushKeyAnswer = { key: publicVapidKey(env) };
  return json(answer, 200, NO_STORE);
}

/**
 * POST /api/alerts: 201 {}, {error: AlertError}, or 503 when the server has no push keys. A new
 * push address gets a test push first (audit F3); without `background` (some tests) it does not.
 */
export async function postAlert(
  request: Request, env: Env, now: Date, background?: Background,
): Promise<Response> {
  if (!publicVapidKey(env)) return error(503, "alerts unavailable");
  const body = await readJson(request, ALERT_BODY_BYTES);
  if (!body.ok) return refuse(body.reason);
  const parsed = parseAlertRequest(body.value);
  if (typeof parsed === "string") return refuse(parsed);
  const keys = await writerKeys(env.DB, request, parsed.device, now, { wide: true });
  const check = background ? pushCheck(env, background.fetch, now) : undefined;
  const refused = await acceptAlert(env.DB, parsed, keys, now, check);
  if (refused) return refuse(refused);
  if (env.EMAIL && env.FEEDBACK_TO) background?.waitUntil(checkAlertCap(env, now));
  return json({}, 201, NO_STORE);
}

/** POST /api/alerts/off: 201 {} also when there was nothing to remove. Never rate limited. */
export async function postAlertOff(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request, ALERT_BODY_BYTES);
  if (!body.ok) return refuse(body.reason);
  const parsed = parseAlertOffRequest(body.value);
  if (!parsed) return refuse("bad_request");
  await removeAlert(env.DB, parsed);
  return json({}, 201, NO_STORE);
}
