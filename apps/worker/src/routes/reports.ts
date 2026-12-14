import { REPORT_LIMITS, REPORT_RULES, REPORTS_MAX_AGE_S } from "@svitlomap/shared";
import { loadFeedRows } from "../db/reports.ts";
import type { Env } from "../env.ts";
import { readJson } from "../http/body.ts";
import { cacheFor, json, NO_STORE, refuse } from "../http/responses.ts";
import { acceptReport } from "../reports/accept.ts";
import { buildFeed } from "../reports/feed.ts";
import { writerKeys } from "../reports/keys.ts";
import { parseReportRequest } from "../reports/validate.ts";

const ago = (now: Date, ms: number) => new Date(now.getTime() - ms).toISOString();

/** GET /api/reports: the reports that can still count, and user places. */
export async function getReports(_params: URLSearchParams, env: Env, now: Date) {
  const rows = await loadFeedRows(
    env.DB, ago(now, REPORT_RULES.maxAgeMs), ago(now, REPORT_RULES.socketMaxAgeMs));
  return json(buildFeed(rows), 200, cacheFor(REPORTS_MAX_AGE_S));
}

/** POST /api/reports: 201 {} or {error: ReportError}. */
export async function postReport(request: Request, env: Env, now: Date) {
  const body = await readJson(request, REPORT_LIMITS.maxBodyBytes);
  if (!body.ok) return refuse(body.reason);
  const report = parseReportRequest(body.value);
  if (!report) return refuse("bad_request");

  const keys = await writerKeys(env.DB, request, report.device, now);
  const refused = await acceptReport(env.DB, report, keys, now);
  return refused ? refuse(refused) : json({}, 201, NO_STORE);
}
