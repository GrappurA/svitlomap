export interface Env {
  DB: D1Database;
  // Web push (apps/worker/.dev.vars locally). Without all three, return alerts are off.
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}
