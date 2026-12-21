// Serves a build of the app to the measuring browser over one shared, slowed-down link: the app,
// its data and (through this server) the OpenFreeMap background. Schedules are made up.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { gzipSync } from "node:zlib";

const BASEMAP = "https://tiles.openfreemap.org";
const SLOW = { bytesPerMs: 200, delayMs: 150 }; // 1.6 Mbit/s, as in the earlier measurements
const CHUNK = 8192;
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".geojson": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff",
};

/** Four subqueues out, four with power, the rest without hours, so every colour but yellow shows. */
function schedule() {
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Kyiv" }).format(new Date());
  const out = [{ from: "00:00", to: "24:00" }];
  const groups = Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((queue) =>
    [[`${queue}.1`, queue % 2 ? out : []], [`${queue}.2`, queue % 2 ? [] : out]]));
  return {
    date, groups, sourceUpdatedAt: `${date} 00:00`, fetchedAt: new Date().toISOString(), tomorrow: null,
  };
}

/** One link for everything: each piece waits for its turn. */
function createLink() {
  let free = 0;
  const link = { slow: true, take };
  async function take(bytes) {
    free = Math.max(free, performance.now()) + bytes / SLOW.bytesPerMs;
    const wait = free - performance.now();
    if (wait > 1) await sleep(wait);
  }
  return link;
}

export async function serve(dist) {
  const link = createLink();
  const background = new Map(); // kept for the whole measurement, so every run gets the same
  const packed = new Map();
  let here = "";

  const ownAddress = (text) => text
    .replaceAll(BASEMAP, `${here}/ofm`)
    .replaceAll(String.raw`https:\/\/tiles\.openfreemap\.org`, `${here}/ofm`.replaceAll("/", String.raw`\/`));

  async function basemap(path) {
    if (!background.has(path)) {
      background.set(path, fetch(BASEMAP + path).then(async (answer) => {
        const type = answer.headers.get("content-type") ?? "";
        let body = Buffer.from(await answer.arrayBuffer());
        if (type.includes("json")) body = Buffer.from(ownAddress(body.toString("utf8")));
        return { status: answer.status, type, body };
      }));
    }
    return background.get(path);
  }

  function file(path) {
    let full = join(dist, normalize(path));
    if (!full.startsWith(normalize(dist))) return null;
    if (path === "/" || path === "/vinnytsia") full = join(dist, "index.html");
    if (!existsSync(full) || !statSync(full).isFile()) return null;
    const type = TYPES[extname(full)] ?? "application/octet-stream";
    let body = readFileSync(full);
    if (/\.(html|js)$/.test(full)) body = Buffer.from(ownAddress(body.toString("utf8")));
    // Browsers take Brotli only over HTTPS: gzip is sent, the live Brotli size is charged.
    const cost = existsSync(`${full}.br`) ? statSync(`${full}.br`).size : undefined;
    return { status: 200, type, body, cost };
  }

  const server = createServer(async (request, response) => {
    const url = new URL(request.url, here);
    const started = performance.now();
    // MEASURE_SLOW=1 names every answer that takes over 5 s; MEASURE_SLOW=all also lists every answer.
    if (process.env.MEASURE_SLOW) {
      response.once("close", () => {
        const took = performance.now() - started;
        if (took > 5000) console.warn(`slow answer ${Math.round(took)} ms: ${url.pathname}`);
        if (process.env.MEASURE_SLOW === "all") console.warn(`${Math.round(started)} ${response.statusCode} ${url.pathname}`);
      });
    }
    const json = (value) => ({ status: 200, type: "application/json", body: Buffer.from(JSON.stringify(value)) });
    let answer;
    try {
      if (url.pathname === "/api/schedule") answer = json(schedule());
      else if (url.pathname === "/api/reports") answer = json({ power: [], sockets: [], places: [] });
      else if (url.pathname.startsWith("/ofm/")) answer = await basemap(url.pathname.slice(4));
      else answer = file(url.pathname);
    } catch (cause) {
      console.warn(url.pathname, String(cause));
    }
    if (!answer) return response.writeHead(404, { "cache-control": "no-store" }).end();
    let { body } = answer;
    // Nothing from the browser's own HTTP cache: only what the app and its service worker keep.
    const headers = { "content-type": answer.type, "cache-control": "no-store" };
    if (/text|json|svg|protobuf/.test(answer.type) && body.length > 1000) {
      if (!packed.has(url.pathname)) packed.set(url.pathname, gzipSync(body));
      body = packed.get(url.pathname);
      headers["content-encoding"] = "gzip";
    }
    const share = (answer.cost ?? body.length) / body.length;
    if (link.slow) await sleep(SLOW.delayMs);
    response.writeHead(answer.status, headers);
    for (let at = 0; at < body.length && !response.destroyed; at += CHUNK) {
      const piece = body.subarray(at, at + CHUNK);
      if (link.slow) await link.take(piece.length * share);
      response.write(piece);
    }
    response.end();
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  here = `http://localhost:${server.address().port}`;
  return {
    url: `${here}/`,
    setSlow: (slow) => void (link.slow = slow),
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
