// POST /api/feedback. Answers 201 {ok: true} or {error: ReportError}.
import type { FeedbackRequest, ReportError } from "@svitlomap/shared";
import { deviceId } from "./device-id.ts";
import { readRefusal } from "./report-api.ts";

export type FeedbackOutcome =
  | { ok: true }
  | { ok: false; problem: ReportError | "offline" | "failed" };

export async function sendFeedback(
  message: Omit<FeedbackRequest, "device">,
): Promise<FeedbackOutcome> {
  let response: Response;
  try {
    response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ device: deviceId(), ...message }),
      cache: "no-store",
    });
  } catch {
    return { ok: false, problem: "offline" };
  }
  if (response.status === 201) return { ok: true };
  return { ok: false, problem: readRefusal(await response.json().catch(() => null)) };
}
