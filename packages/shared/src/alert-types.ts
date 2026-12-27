// The contract of /api/push-key, /api/alerts and the pushed messages.
import type { ReportError } from "./report-types.ts";
import type { Outage, Subqueue } from "./types.ts";

/** What the browser's push subscription holds; keys are base64url. */
export interface PushSubscriptionData { endpoint: string; p256dh: string; auth: string }

export interface AlertLine {
  id: string;             // the saved line's ID on the phone; names are never sent
  lat: number | null;     // the saved address's building; null: schedule pushes only, no returns
  lon: number | null;
  subqueues: Subqueue[];
  /** cities.ts id whose schedule its pushes use. Optional in the body (older app copies). */
  city?: string;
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
  group?: number;         // its number in a city that counts groups (group-label.ts)
  at: string;             // ISO 8601 UTC of the newest confirming report
}

/** One line's periods for a day, joined; null when its schedule is unknown. */
export interface LinePeriods { lineId: string; periods: Outage[] | null }

/**
 * Tomorrow's schedule for this phone's lines; `tomorrow_changed` when LOE revised it. `tomorrow`
 * with today's date: hours published late, or during the day itself (then from now on).
 */
export interface TomorrowMessage {
  type: "tomorrow" | "tomorrow_changed";
  date: string;           // YYYY-MM-DD, the day the periods are for
  lines: LinePeriods[];
  /** Gives the push its own tag: which push this is for the date, or 1 for hours published today. */
  count?: number;
}

/** An outage starts soon on these lines; `until` is its end, `nextDay` when it ends after midnight. */
export interface WarningMessage {
  type: "warning";
  date: string;           // the day of `at`
  at: string;             // Kyiv "HH:MM" the outage starts
  lines: { lineId: string; until: string; nextDay: boolean }[];
}

/** Today's schedule changed ahead of now; `lines` hold only changed lines, periods from now on. */
export interface TodayChangedMessage {
  type: "today_changed";
  date: string;
  lines: LinePeriods[];
  count: number;          // which change push this is today, so each gets its own tag
}

export type ScheduleMessage = TomorrowMessage | WarningMessage | TodayChangedMessage;

/** Sent once to a push address the server has not stored yet, to see that it works (audit F3). */
export interface WelcomeMessage { type: "welcome" }

export type PushMessage = ReturnMessage | ScheduleMessage | WelcomeMessage;

/** The refusals of POST /api/alerts: a report's, or the test push did not arrive. */
export type AlertError = ReportError | "push_failed";

export const ALERT_LIMITS = {
  linesPerDevice: 5,
  deviceWritesPerDay: 20,
  ipWritesPerDay: 60,         // per IPv4 address or IPv6 /64
  networkWritesPerDay: 120,   // per IPv6 /48: one person can hold many /64s (audit F3)
  ownerEmailAt: 400,          // the owner gets one email a Kyiv day once this many are stored
  totalAlerts: 500,         // free plan; 2,500 on the paid one (docs/public-launch-plan.md)
  pushesPerReport: 40,      // a Worker request may make 50 subrequests (free plan)
  expiryMs: 30 * 24 * 60 * 60 * 1000,  // an alert the app has not sent again this long is deleted
} as const;
