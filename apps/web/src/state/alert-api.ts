// GET /api/push-key, POST /api/alerts and /api/alerts/off.
import type { AlertError, AlertOffRequest, AlertRequest } from "@svitlomap/shared";
import { readRefusal } from "./report-api.ts";

export type AlertPostResult = { ok: true } | { ok: false; problem: AlertError | "offline" | "failed" };

/** As readRefusal, and also the refusal only alerts have: the test push did not arrive. */
export function readAlertRefusal(body: unknown): AlertError | "failed" {
  const code = (body as { error?: unknown } | null)?.error;
  return code === "push_failed" ? code : readRefusal(body);
}

/** null: the server has no push keys; undefined: it was not reached or answered oddly. */
export async function fetchPushKey(): Promise<string | null | undefined> {
  try {
    const response = await fetch("/api/push-key", { cache: "no-store" });
    if (!response.ok) return undefined;
    return readPushKey(await response.json());
  } catch {
    return undefined;
  }
}

export function readPushKey(body: unknown): string | null | undefined {
  const key = (body as { key?: unknown } | null)?.key;
  if (key === null) return null;
  return typeof key === "string" && key ? key : undefined;
}

async function post(path: string, request: AlertRequest | AlertOffRequest): Promise<AlertPostResult> {
  let response: Response;
  try {
    response = await fetch(path, {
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
  return { ok: false, problem: readAlertRefusal(body) };
}

export const postAlert = (request: AlertRequest) => post("/api/alerts", request);
export const postAlertOff = (request: AlertOffRequest) => post("/api/alerts/off", request);
