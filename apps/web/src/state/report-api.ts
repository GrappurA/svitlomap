// POST /api/reports. Answers 201 {} or {error: ReportError}.
import type { ReportError, ReportRequest } from "@svitlomap/shared";

export type PostResult = { ok: true } | { ok: false; problem: ReportError | "offline" | "failed" };

const ERRORS: readonly ReportError[] =
  ["bad_request", "too_far", "not_found", "too_large", "outside_area", "rate_limited"];

/** The refusal code in a body, or "failed" for anything unexpected. */
export function readRefusal(body: unknown): ReportError | "failed" {
  const code = (body as { error?: unknown } | null)?.error;
  return ERRORS.includes(code as ReportError) ? (code as ReportError) : "failed";
}

export async function postReport(request: ReportRequest): Promise<PostResult> {
  let response: Response;
  try {
    response = await fetch("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      cache: "no-store",
    });
  } catch {
    return { ok: false, problem: "offline" };
  }
  if (response.status === 201) return { ok: true };
  const body: unknown = await response.json().catch(() => null);
  return { ok: false, problem: readRefusal(body) };
}
