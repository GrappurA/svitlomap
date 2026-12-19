// /data/*: the city data files from the static assets. Each data file also exists as a copy
// compressed at the highest Brotli level (`<name>.br`, written by the web build); browsers that
// accept Brotli get that copy as it is. Hashed files never change; the manifest is asked fresh.
import { error } from "./responses.ts";

const TYPES: Record<string, string> = {
  geojson: "application/geo+json",
  json: "application/json",
};
const IMMUTABLE = "public, max-age=31536000, immutable";
const FRESH = "no-cache";

function contentType(path: string): string | undefined {
  return TYPES[path.slice(path.lastIndexOf(".") + 1)];
}

/** A missing asset comes back as the app's index.html (single-page fallback), never as data. */
function isFile(response: Response): boolean {
  return response.ok && !(response.headers.get("content-type") ?? "").startsWith("text/html");
}

function acceptsBrotli(request: Request): boolean {
  return /\bbr\b/.test(request.headers.get("accept-encoding") ?? "");
}

export async function serveDataFile(request: Request, assets: Fetcher | undefined): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return error(405, "method not allowed", { allow: "GET, HEAD" });
  }
  const url = new URL(request.url);
  const type = contentType(url.pathname);
  if (!assets || !type) return error(404, "not found");
  const headers: Record<string, string> = {
    "content-type": type,
    "cache-control": url.pathname.endsWith("/manifest.json") ? FRESH : IMMUTABLE,
    vary: "accept-encoding",
  };
  if (acceptsBrotli(request)) {
    const packed = await assets.fetch(new URL(`${url.pathname}.br`, url));
    if (isFile(packed)) {
      // "manual": the body is Brotli already; the runtime must not compress it again.
      return new Response(request.method === "HEAD" ? null : packed.body, {
        headers: { ...headers, "content-encoding": "br" }, encodeBody: "manual",
      });
    }
  }
  const plain = await assets.fetch(new URL(url.pathname, url));
  if (!isFile(plain)) return error(404, "not found");
  return new Response(request.method === "HEAD" ? null : plain.body, { headers });
}
