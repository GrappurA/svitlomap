// Draws the app icons (a lightning bolt on a dark square) into public/icons/.
// Only Node built-ins. Run after changing the shape: node scripts/make-icons.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const SIZE = 512;
const BACKGROUND = [0x11, 0x18, 0x27];
const BOLT = [0xfa, 0xcc, 0x15];
// Every point lies inside the maskable safe zone (radius 205 around the middle).
const POINTS = [[292, 72], [148, 292], [240, 292], [220, 440], [364, 220], [272, 220]];
const RADIUS = 112;
const SAMPLES = 4;

function inBolt(x, y) {
  let inside = false;
  for (let i = 0, j = POINTS.length - 1; i < POINTS.length; j = i++) {
    const [ax, ay] = POINTS[i];
    const [bx, by] = POINTS[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function inSquare(x, y, radius) {
  const dx = Math.max(radius - x, 0, x - (SIZE - radius));
  const dy = Math.max(radius - y, 0, y - (SIZE - radius));
  return dx * dx + dy * dy <= radius * radius;
}

/** RGBA rows, each prefixed with the PNG "no filter" byte, supersampled for smooth edges. */
function pixels(size, radius) {
  const rows = Buffer.alloc(size * (size * 4 + 1));
  const step = SIZE / size / SAMPLES;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let covered = 0;
      let bolt = 0;
      for (let s = 0; s < SAMPLES * SAMPLES; s++) {
        const x = (px * SAMPLES + (s % SAMPLES) + 0.5) * step;
        const y = (py * SAMPLES + Math.floor(s / SAMPLES) + 0.5) * step;
        if (!inSquare(x, y, radius)) continue;
        covered++;
        if (inBolt(x, y)) bolt++;
      }
      const at = py * (size * 4 + 1) + 1 + px * 4;
      const mix = covered ? bolt / covered : 0;
      for (let c = 0; c < 3; c++) {
        rows[at + c] = Math.round(BACKGROUND[c] + (BOLT[c] - BACKGROUND[c]) * mix);
      }
      rows[at + 3] = Math.round((255 * covered) / (SAMPLES * SAMPLES));
    }
  }
  return rows;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function png(size, radius) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels(size, radius), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const hex = (rgb) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">
  <rect width="${SIZE}" height="${SIZE}" rx="${RADIUS}" fill="${hex(BACKGROUND)}"/>
  <polygon points="${POINTS.map((p) => p.join(",")).join(" ")}" fill="${hex(BOLT)}"/>
</svg>
`;

const out = fileURLToPath(new URL("../public/icons/", import.meta.url));
mkdirSync(out, { recursive: true });
writeFileSync(out + "icon.svg", svg);
writeFileSync(out + "icon-192.png", png(192, RADIUS));
writeFileSync(out + "icon-512.png", png(512, RADIUS));
writeFileSync(out + "icon-maskable-512.png", png(512, 0));
writeFileSync(out + "apple-touch-icon.png", png(180, 0));
