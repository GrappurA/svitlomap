import { describe, expect, it } from "vitest";
import { serveDataFile } from "../src/http/data-files.ts";
import { handleRequest } from "../src/http/router.ts";
import type { Env } from "../src/env.ts";

const ZONES = "/data/lviv/zones.1c7731dd36.geojson";
const PACKED = new Uint8Array([11, 22, 33]);

/** Static assets as the runtime serves them: a missing path gives index.html (SPA fallback). */
function assets(files: Record<string, BodyInit>): Fetcher {
  return {
    fetch: async (input: RequestInfo | URL) => {
      const path = new URL(String(input instanceof Request ? input.url : input)).pathname;
      const body = files[path];
      if (body === undefined) {
        return new Response("<!doctype html>", { headers: { "content-type": "text/html" } });
      }
      return new Response(body, { headers: { "content-type": "application/octet-stream" } });
    },
  } as unknown as Fetcher;
}

const store = assets({
  [ZONES]: '{"type":"FeatureCollection"}',
  [`${ZONES}.br`]: PACKED,
  "/data/lviv/manifest.json": '{"city":"lviv"}',
});

const get = (path: string, encoding = "gzip, deflate, br", method = "GET") =>
  serveDataFile(new Request(`https://x.test${path}`, {
    method, headers: { "accept-encoding": encoding },
  }), store);

describe("/data/* files", () => {
  it("sends the Brotli copy as it is to browsers that accept Brotli", async () => {
    const response = await get(ZONES);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-encoding")).toBe("br");
    expect(response.headers.get("content-type")).toBe("application/geo+json");
    expect(response.headers.get("cache-control")).toContain("immutable");
    expect(response.headers.get("vary")).toBe("accept-encoding");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PACKED);
  });

  it("sends the plain file to others", async () => {
    const response = await get(ZONES, "gzip");
    expect(response.headers.get("content-encoding")).toBeNull();
    expect(await response.text()).toBe('{"type":"FeatureCollection"}');
  });

  it("asks for the manifest fresh every time", async () => {
    const response = await get("/data/lviv/manifest.json");
    expect(response.headers.get("cache-control")).toBe("no-cache");
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(await response.json()).toEqual({ city: "lviv" });
  });

  it("answers 404 for a missing file instead of the app's page", async () => {
    expect((await get("/data/lviv/zones.0000000000.geojson")).status).toBe(404);
    expect((await get("/data/lviv/readme.txt")).status).toBe(404);
  });

  it("answers HEAD without a body and refuses other methods", async () => {
    const head = await get(ZONES, "br", "HEAD");
    expect(head.status).toBe(200);
    expect(head.body).toBeNull();
    expect((await get(ZONES, "br", "POST")).status).toBe(405);
  });

  it("is reached through the router", async () => {
    const env = { ASSETS: store } as unknown as Env;
    const response = await handleRequest(new Request(`https://x.test${ZONES}`), env, new Date());
    expect(response.status).toBe(200);
  });
});
