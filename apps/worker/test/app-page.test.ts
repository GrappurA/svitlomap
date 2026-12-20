import { describe, expect, it } from "vitest";
import type { Env } from "../src/env.ts";
import { handleRequest } from "../src/http/router.ts";

/** Static assets with `not_found_handling = "none"`: only "/" exists here. */
const ASSETS = {
  fetch: async (input: URL, init?: RequestInit) => {
    if (input.pathname !== "/") return new Response(null, { status: 404 });
    if (new Headers(init?.headers).get("if-none-match") === '"page"') {
      return new Response(null, { status: 304 });
    }
    return new Response(init?.method === "HEAD" ? null : "<!doctype html>", {
      headers: { "content-type": "text/html", etag: '"page"' },
    });
  },
} as unknown as Fetcher;

const ask = (path: string, init?: RequestInit) =>
  handleRequest(new Request(`https://x.test${path}`, init), { ASSETS } as unknown as Env, new Date());

describe("paths with no file", () => {
  it.each(["/vinnytsia", "/lviv", "/lviv/", "/some/page", "/vinnytsia?x=a.js"])(
    "gives the app's page for %s", async (path) => {
      const response = await ask(path);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe("<!doctype html>");
    });

  it.each([
    "/assets/index-OLD.js", "/assets/index-OLD.css", "/assets/no-extension", "/workbox-old.js",
    "/favicon.ico", "/icons/none.png", "/data/lviv/zones.0000000000.geojson",
  ])("answers 404, never kept, for the missing file %s", async (path) => {
    const response = await ask(path);
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-type")).not.toContain("text/html");
  });

  it.each(["/api/nothing", "/api", "/__scheduled"])("never gives the page for %s", async (path) => {
    expect((await ask(path)).status).toBe(404);
  });

  it("passes the browser's headers on, so an unchanged page is a 304", async () => {
    expect((await ask("/lviv", { headers: { "if-none-match": '"page"' } })).status).toBe(304);
  });

  it("answers HEAD without a body and refuses other methods", async () => {
    const head = await ask("/lviv", { method: "HEAD" });
    expect(head.status).toBe(200);
    expect(head.body).toBeNull();
    expect((await ask("/lviv", { method: "POST" })).status).toBe(405);
  });
});
