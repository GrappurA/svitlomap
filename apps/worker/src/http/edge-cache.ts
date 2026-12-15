// Keeps public GET answers in Cloudflare's cache of the data centre that made them, so repeated
// calls skip D1. Only 200 answers marked `public, max-age` are kept, for that long.
// The key holds only the parameters the route reads, and request headers never skip the cache:
// otherwise a script could reach D1 on every call by adding junk to the URL or `no-cache`.
// Cloudflare may rewrite the kept copy's cache-control (4 hours by the zone's Browser Cache TTL),
// so the real max-age is kept in a header of our own.

export interface EdgeCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
  delete(request: Request): Promise<boolean>;
}

const STORED_AT = "x-stored-at";
const KEPT_MAX_AGE = "x-kept-max-age";

function maxAge(response: Response): number | null {
  const control = response.headers.get("cache-control") ?? "";
  const found = /\bmax-age=(\d+)/.exec(control);
  return /\bpublic\b/.test(control) && found && Number(found[1]) > 0 ? Number(found[1]) : null;
}

export function storable(response: Response): boolean {
  return response.status === 200 && maxAge(response) !== null;
}

/** The path and the route's own parameters, in a fixed order; everything else is dropped. */
export function cacheKey(url: URL, params: readonly string[]): Request {
  const kept = new URLSearchParams();
  for (const name of params) {
    const value = url.searchParams.get(name);
    if (value !== null) kept.set(name, value);
  }
  const query = kept.toString();
  return new Request(`${url.origin}${url.pathname}${query ? `?${query}` : ""}`, { method: "GET" });
}

/** A kept answer whose max-age is cut to what is left of it, so browsers never add a second one. */
export async function cachedAnswer(
  cache: EdgeCache | undefined, key: Request, now: Date,
): Promise<Response | null> {
  const kept = cache ? await cache.match(key) : undefined;
  if (!kept) return null;
  const age = Number(kept.headers.get(KEPT_MAX_AGE) ?? NaN);
  const storedAt = Date.parse(kept.headers.get(STORED_AT) ?? "");
  if (Number.isNaN(age) || Number.isNaN(storedAt)) return null;
  const left = age - Math.floor((now.getTime() - storedAt) / 1000);
  if (left <= 0) return null;
  const answer = new Response(kept.body, kept);
  answer.headers.set("cache-control", `public, max-age=${left}`);
  answer.headers.delete(STORED_AT);
  answer.headers.delete(KEPT_MAX_AGE);
  return answer;
}

/** Keeps a copy of a storable answer; the returned answer is the one to send. */
export function keep(
  cache: EdgeCache | undefined, key: Request, response: Response, now: Date,
  waitUntil: ((promise: Promise<unknown>) => void) | undefined,
): Response {
  if (!cache || !waitUntil || !storable(response)) return response;
  const copy = new Response(response.clone().body, response);
  copy.headers.set(STORED_AT, now.toISOString());
  copy.headers.set(KEPT_MAX_AGE, String(maxAge(response)));
  waitUntil(cache.put(key, copy).catch(() => {}));
  return response;
}

/** Drops a kept answer (in this data centre), e.g. the report feed after an accepted report. */
export function forget(
  cache: EdgeCache | undefined, key: Request,
  waitUntil: ((promise: Promise<unknown>) => void) | undefined,
): void {
  if (cache && waitUntil) waitUntil(cache.delete(key).catch(() => false));
}
