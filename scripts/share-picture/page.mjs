// The picture as a web page: the map on the right, fading into the app's navy under the text.
import { HEIGHT, WIDTH } from "./map-paths.mjs";

// The app's colours: STATUS_COLORS in apps/web/src/app/status-style.ts and --navy. Grey is lighter,
// so buildings without data stay in the background.
const COLOURS = { grey: "#cbcedb", green: "#2fae68", yellow: "#f08a24", red: "#e5484d" };
const NAVY = "#232f63";

const face = (font, weight, script, range) => `@font-face {
  font-family: Onest; font-weight: ${weight}; src: url("${font(`${script}-${weight}`)}");
  unicode-range: ${range};
}`;

export function page({ paths, icon, font }) {
  const faces = [600, 800].flatMap((weight) => [
    face(font, weight, "cyrillic", "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116"),
    face(font, weight, "latin", "U+0000-00FF,U+2000-206F"),
  ]).join("\n");
  const map = Object.entries(paths)
    .map(([name, d]) => `<path d="${d}" fill="${COLOURS[name]}" fill-rule="evenodd"/>`).join("");
  return `<!doctype html><html lang="uk"><meta charset="utf-8"><style>
${faces}
* { box-sizing: border-box; margin: 0; }
body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; position: relative;
  background: #eef0f6; color: #fff; font-family: Onest, sans-serif; }
svg.map, .shade { position: absolute; inset: 0; }
.shade { background: linear-gradient(90deg, ${NAVY} 0 46%, ${NAVY}e6 54%, ${NAVY}00 72%); }
.text { position: absolute; left: 72px; top: 0; bottom: 0; width: 560px; display: flex;
  flex-direction: column; justify-content: center; }
.name { display: flex; align-items: center; gap: 20px; font-size: 44px; font-weight: 600; }
.name svg { width: 76px; height: 76px; }
h1 { margin-top: 40px; font-size: 64px; line-height: 1.08; font-weight: 800;
  letter-spacing: -0.02em; }
p { margin-top: 30px; font-size: 30px; line-height: 1.35; font-weight: 600; color: #d5daf0; }
.credit { position: absolute; right: 12px; bottom: 10px; padding: 3px 9px; border-radius: 6px;
  background: #ffffffd9; color: #333a55; font-size: 15px; font-weight: 600; }
</style><body>
<svg class="map" width="${WIDTH}" height="${HEIGHT}">${map}</svg>
<div class="shade"></div>
<div class="text">
  <div class="name">${icon}SvitloMap</div>
  <h1>Де зарядитись, коли немає світла</h1>
  <p>Мапа світла у Львові, Вінниці, Івано-Франківську та Хмельницькому: будинки, графіки та місця з розетками</p>
</div>
<div class="credit">© OpenStreetMap contributors</div>
</body></html>`;
}
