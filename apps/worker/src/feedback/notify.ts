// Emails a stored message to the owner. Runs in the background and never throws: the message is
// already in D1, so a failed email only gets logged, without its text or any address.
import type { FeedbackRequest } from "@svitlomap/shared";
import type { Env } from "../env.ts";
import { feedbackEmail } from "./email.ts";

/** Only the code or the error's type: Cloudflare's messages may quote an address. */
function reason(cause: unknown): string {
  const code = (cause as { code?: unknown } | null)?.code;
  if (typeof code === "string") return code;
  return cause instanceof Error ? cause.name : "unknown";
}

export async function emailFeedback(env: Env, request: FeedbackRequest, now: Date): Promise<void> {
  if (!env.EMAIL || !env.FEEDBACK_TO) return;
  try {
    await env.EMAIL.send(feedbackEmail(request, env.FEEDBACK_TO, now));
  } catch (cause) {
    console.error("feedback email failed:", reason(cause));
  }
}
