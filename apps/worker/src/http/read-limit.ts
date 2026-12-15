// Per-IP cap on all API calls, through Cloudflare's rate limiting binding (no D1 cost).
// Counted per Cloudflare location and approximate: enough to stop one script from using up
// D1's free daily reads, while many phones behind one mobile operator's IP still fit. The cap
// itself is set in wrangler.toml.
import { ipNetwork } from "../reports/hash.ts";
import { error, refuse } from "./responses.ts";

export const RETRY_AFTER_S = 60;

/** The key a caller is counted under: its IPv4 address or IPv6 /64 network. */
export function callerKey(request: Request): string {
  return `ip:${ipNetwork(request.headers.get("cf-connecting-ip") ?? "none")}`;
}

/**
 * A 429 answer when the caller is over the cap; null when it may go on or no limiter is bound.
 * A refused POST answers {error: "rate_limited"}, which the app already explains.
 */
export async function overLimit(
  limiter: RateLimit | undefined, request: Request, kind: "get" | "post",
): Promise<Response | null> {
  if (!limiter) return null;
  const { success } = await limiter.limit({ key: callerKey(request) });
  if (success) return null;
  const answer = kind === "post" ? refuse("rate_limited") : error(429, "too many requests");
  answer.headers.set("retry-after", String(RETRY_AFTER_S));
  return answer;
}
