import type { AlertError } from "@svitlomap/shared";

/** Seconds a browser may reuse an answer. The schedule changes; the lists only on import. */
export const MAX_AGE = { schedule: 60, address: 300, lists: 3600 } as const;

export const NO_STORE = { "cache-control": "no-store" };

export function cacheFor(seconds: number): Record<string, string> {
  return { "cache-control": `public, max-age=${seconds}` };
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers });
}

export function error(status: number, message: string, headers: Record<string, string> = {}): Response {
  return json({ error: message }, status, { ...NO_STORE, ...headers });
}

const REPORT_ERROR_STATUS = {
  bad_request: 400, too_far: 403, not_found: 404, too_large: 413, outside_area: 422,
  rate_limited: 429,
  push_failed: 424, // the test push of a new alert address did not arrive (audit F3)
} as const satisfies Record<AlertError, number>;

/** A refused POST: {error: ReportError}, or for alerts {error: AlertError}. */
export function refuse(code: AlertError): Response {
  return json({ error: code }, REPORT_ERROR_STATUS[code], NO_STORE);
}
