import type { QueueBody } from "./jobs.ts";

export interface Env {
  DB: D1Database;
  // The built web app (wrangler.toml [assets]); /data/* is read from it. Absent in most tests.
  ASSETS?: Fetcher;
  // Per-IP cap on API calls (wrangler.toml [[ratelimits]]). Absent in tests: no cap.
  READ_LIMIT?: RateLimit;
  // Web push (apps/worker/.dev.vars locally). Without all three, return alerts are off.
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  // Pushes waiting to be sent, and jobs that need a run of their own (jobs.ts) (wrangler.toml [[queues]]). Absent in most tests: sent at once.
  PUSHES?: Queue<QueueBody>;
  // Emails each review to the owner (feedback/notify.ts). Without both, reviews are only stored.
  EMAIL?: SendEmail;
  FEEDBACK_TO?: string; // a secret: the address must be verified in Cloudflare
}
