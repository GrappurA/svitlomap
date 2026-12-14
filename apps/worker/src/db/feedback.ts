import type { FeedbackRequest } from "@svitlomap/shared";

export function feedbackStatement(
  db: D1Database, { text, contact }: FeedbackRequest, at: string,
): D1PreparedStatement {
  return db.prepare("INSERT INTO feedback (text, contact, created_at) VALUES (?, ?, ?)")
    .bind(text, contact, at);
}
