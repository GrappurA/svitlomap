// Checks the daily caps and stores a message, without anything that says who sent it.
import { FEEDBACK_LIMITS, type FeedbackRequest, type ReportError } from "@svitlomap/shared";
import { feedbackStatement } from "../db/feedback.ts";
import { countHits, hitStatement } from "../db/rate.ts";
import type { Keys } from "../reports/keys.ts";

export async function acceptFeedback(
  db: D1Database, request: FeedbackRequest, keys: Keys, now: Date,
): Promise<ReportError | null> {
  const since = new Date(now.getTime() - FEEDBACK_LIMITS.windowMs).toISOString();
  const [device, ip] = await Promise.all([
    countHits(db, keys.deviceHash, "feedback", since),
    countHits(db, keys.ipHash, "feedback", since),
  ]);
  if (device >= FEEDBACK_LIMITS.devicePerDay || ip >= FEEDBACK_LIMITS.ipPerDay) {
    return "rate_limited";
  }
  const at = now.toISOString();
  await db.batch([
    feedbackStatement(db, request, at),
    hitStatement(db, keys.deviceHash, "feedback", at),
    hitStatement(db, keys.ipHash, "feedback", at),
  ]);
  return null;
}
