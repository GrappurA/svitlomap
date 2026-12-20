// Requests that match no static file and no route. A page address (`/vinnytsia`) gets the app's start
// page. A missing file gets an honest 404: with the page in its place, a browser or a service worker
// that is one deploy behind would take it for the script it asked for.
import { error } from "./responses.ts";

/** Paths of the Worker itself, never pages of the app. */
const OWN = /^\/(api|__scheduled)(\/|$)/;

function isPage(path: string): boolean {
  if (OWN.test(path) || path.startsWith("/assets/")) return false;
  return !path.slice(path.lastIndexOf("/") + 1).includes(".");
}

export async function serveAppPage(request: Request, assets: Fetcher | undefined): Promise<Response> {
  const url = new URL(request.url);
  if (!assets || !isPage(url.pathname)) return error(404, "not found");
  if (request.method !== "GET" && request.method !== "HEAD") {
    return error(405, "method not allowed", { allow: "GET, HEAD" });
  }
  // "/" and not "/index.html", which the assets answer with a redirect to "/". The headers go along,
  // so a browser that already has the page gets a 304.
  return assets.fetch(new URL("/", url), { method: request.method, headers: request.headers });
}
