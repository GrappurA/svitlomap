import { inServiceArea, REPORT_LIMITS, REPORT_RULES, REPORTS_MAX_AGE_S } from "@svitlomap/shared";
import { notifyReturns } from "../alerts/notify.ts";
import { loadFeedRows } from "../db/reports.ts";
import type { Env } from "../env.ts";
import { readJson } from "../http/body.ts";
import type { Background } from "../http/background.ts";
import { cacheFor, json, NO_STORE, refuse } from "../http/responses.ts";
import { acceptReport } from "../reports/accept.ts";
import { buildFeed } from "../reports/feed.ts";
import { writerKeys } from "../reports/keys.ts";
import { parseReportRequest } from "../reports/validate.ts";

const ago = (now: Date, ms: number) => new Date(now.getTime() - ms).toISOString();

/** GET /api/reports: the reports that can still count, and user places. */
export async function getReports(_params: URLSearchParams, env: Env, now: Date) {
  const rows = await loadFeedRows(
    env.DB, ago(now, REPORT_RULES.maxAgeMs), ago(now, REPORT_RULES.socketMaxAgeMs),
    ago(now, REPORT_RULES.crowdMaxAgeMs));
  return json(buildFeed(rows), 200, cacheFor(REPORTS_MAX_AGE_S));
}

/**
 * POST /api/reports: 201 {} or {error: ReportError}. A stored «є» power report then sends return
 * alerts in the background, so the answer never waits for push services.
 */
export async function postReport(request: Request, env: Env, now: Date, background?: Background) {
  const body = await readJson(request, REPORT_LIMITS.maxBodyBytes);
  if (!body.ok) return refuse(body.reason);
  const report = parseReportRequest(body.value);
  if (!report) return refuse("bad_request");
  // Before any database read: a phone or building outside the cities costs nothing.
  const outside = !inServiceArea(report.phone)
    || (report.target.type === "building" && !inServiceArea(report.target));
  if (outside) return refuse("outside_area");

  const keys = await writerKeys(env.DB, request, report.device, now);
  const stored = await acceptReport(env.DB, report, keys, now);
  if (typeof stored === "string") return refuse(stored);
  if (background && report.value === "on" && stored.length) {
    background.waitUntil(notifyReturns(env.DB, background.fetch, env, stored, now));
  }
  return json({}, 201, NO_STORE);
}
