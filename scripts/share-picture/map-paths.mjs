// Buildings around the middle of Lviv as SVG paths, one per colour.
export const WIDTH = 1200;
export const HEIGHT = 630;

const SPOT = { lon: 24.0316, lat: 49.8419, x: 880, y: 315 }; // Rynok Square, right of the text
const PX_PER_M = 0.62;
const M_PER_LAT = 111_320;
const M_PER_LON = M_PER_LAT * Math.cos((SPOT.lat * Math.PI) / 180);

// An example evening: these subqueues are off, these go off soon, the rest have power.
const OFF = ["1.2", "3.1", "4.2", "5.1", "6.1"];
const SOON = ["2.1", "5.2"];

const colour = (q) => {
  if (!q?.length) return "grey";
  if (OFF.includes(q[0])) return "red";
  return SOON.includes(q[0]) ? "yellow" : "green";
};

const point = ([lon, lat]) => [
  SPOT.x + (lon - SPOT.lon) * M_PER_LON * PX_PER_M,
  SPOT.y - (lat - SPOT.lat) * M_PER_LAT * PX_PER_M,
];

const visible = ([x, y]) => x > -40 && x < WIDTH + 40 && y > -40 && y < HEIGHT + 40;

/** {red, yellow, green, grey}: path data of every building in the picture. */
export function mapPaths(features) {
  const paths = { grey: "", green: "", yellow: "", red: "" };
  for (const { geometry, properties } of features) {
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    for (const rings of polygons) {
      if (!visible(point(rings[0][0]))) continue;
      for (const ring of rings) {
        const points = ring.map((p) => point(p).map((n) => n.toFixed(1)).join(" "));
        paths[colour(properties.q)] += `M${points.join("L")}Z`;
      }
    }
  }
  return paths;
}
