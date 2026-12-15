// Worker-only timings of return alerts (the shared contract is ALERT_LIMITS).
import { ALERT_LIMITS } from "@svitlomap/shared";

const HOUR = 60 * 60 * 1000;

export const ALERT_TIMES = {
  expiryMs: ALERT_LIMITS.expiryMs,  // an alert the app has not sent again for this long is deleted
  minGapMs: HOUR,            // at most one message per line and subqueue in this span
  returnKeepMs: 2 * HOUR,    // a return message is useless later than this
  sentKeepMs: 24 * HOUR,     // alert_sent rows are pruned after this; outages are remembered 2 h
} as const;
