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
