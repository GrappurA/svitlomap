export interface Env {
  DB: D1Database;
  // Per-IP cap on API calls (wrangler.toml [[ratelimits]]). Absent in tests: no cap.
  READ_LIMIT?: RateLimit;
  // Web push (apps/worker/.dev.vars locally). Without all three, return alerts are off.
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  // Emails each review to the owner (feedback/notify.ts). Without both, reviews are only stored.
  EMAIL?: SendEmail;
  FEEDBACK_TO?: string; // a secret: the address must be verified in Cloudflare
}
