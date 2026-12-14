// The contract of /api/push-key, /api/alerts and the pushed message.
import type { Subqueue } from "./types.ts";

/** What the browser's push subscription holds; keys are base64url. */
export interface PushSubscriptionData { endpoint: string; p256dh: string; auth: string }

export interface AlertLine {
  id: string;             // the saved line's ID on the phone; names are never sent
  lat: number;            // the saved address's building
  lon: number;
  subqueues: Subqueue[];
}

/** POST /api/alerts, answered 201 {}. Sending the same line again replaces it. */
export interface AlertRequest {
  device: string;
  subscription: PushSubscriptionData;
  line: AlertLine;
}

/** POST /api/alerts/off, answered 201 {} also when there was nothing to remove. */
export interface AlertOffRequest { device: string; lineId: string }

/** GET /api/push-key; null when the server has no push keys, so alerts are unavailable. */
export interface PushKeyAnswer { key: string | null }

/** The decrypted push payload the service worker receives. */
export interface ReturnMessage {
  type: "return";
  lineId: string;
  subqueue: Subqueue;
  at: string;             // ISO 8601 UTC of the newest confirming report
}

export const ALERT_LIMITS = {
  linesPerDevice: 5,
  deviceWritesPerDay: 20,
  ipWritesPerDay: 60,
  totalAlerts: 500,         // protects the free plan
  pushesPerReport: 40,      // a Worker request may make 50 subrequests
  expiryMs: 30 * 24 * 60 * 60 * 1000,  // an alert the app has not sent again this long is deleted
} as const;
