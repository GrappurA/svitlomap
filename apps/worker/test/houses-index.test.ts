// F1: the strip index finds the same houses as the old latitude/longitude box query, and is used.
import { SUBQUEUES, type Subqueue } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { findHousesNear, stripsBetween } from "../src/db/targets.ts";
import { boxAround } from "../src/reports/placement.ts";
import { fakeD1 } from "./fake-d1.ts";

// A small deterministic random generator, so a failure can be repeated.
function random(seed: number) {
  let state = seed;
  return () => ((state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

function setup() {
  const { db, sqlite } = fakeD1();
  const rnd = random(7);
  const insert = sqlite.prepare(
    "INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon) VALUES (1, ?, ?, ?, ?, ?)");
  sqlite.exec("BEGIN");
  for (let n = 0; n < 6000; n++) {
    const lat = 49.78 + rnd() * 0.1; const lon = 23.95 + rnd() * 0.15;
    insert.run(String(n), String(n), SUBQUEUES[Math.floor(rnd() * SUBQUEUES.length)]!, lat, lon);
  }
  insert.run("x", "x", "1.1", null, null); // a house with no position
  sqlite.exec("COMMIT");
  return { db, sqlite, rnd };
}

/** The query before the strip index. */
function oldQuery(sqlite: ReturnType<typeof fakeD1>["sqlite"], point: { lat: number; lon: number },
  metres: number, subqueues: Subqueue[]) {
  const box = boxAround(point, metres);
  return sqlite.prepare(
    `SELECT DISTINCT subqueue, lat, lon FROM houses
     WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ? AND subqueue IN (${subqueues.map(() => "?").join(", ")})`,
  ).all(box.minLat, box.maxLat, box.minLon, box.maxLon, ...subqueues)
    .map((r) => JSON.stringify([r.subqueue, r.lat, r.lon])).sort();
}

describe("findHousesNear", () => {
  it("finds the same houses as the old query at many random points and radii", async () => {
    const { db, sqlite, rnd } = setup();
    let found = 0;
    for (let n = 0; n < 300; n++) {
      const point = { lat: 49.78 + rnd() * 0.1, lon: 23.95 + rnd() * 0.15 };
      const metres = [30, 100, 300][n % 3]!;
      const subqueues = SUBQUEUES.filter(() => rnd() < 0.5);
      const now = (await findHousesNear(db, point, metres, subqueues))
        .map((h) => JSON.stringify([h.subqueue, h.lat, h.lon])).sort();
      const before = subqueues.length ? oldQuery(sqlite, point, metres, subqueues) : [];
      expect(now).toEqual(before);
      found += now.length;
    }
    expect(found).toBeGreaterThan(100); // the comparison was not empty
  });

  it("lists every strip the box touches, including a box on a strip edge", () => {
    expect(stripsBetween(24.0305, 24.0325)).toEqual([24030, 24031, 24032]);
    expect(stripsBetween(24.031, 24.031)).toEqual([24031]);
  });

  it("uses the new index, not a table scan or the old index", () => {
    const { db, sqlite } = setup();
    const statements: string[] = [];
    const spy = new Proxy(db, {
      get: (target, key) => key === "prepare"
        ? (sql: string) => { statements.push(sql); return target.prepare(sql); }
        : (target as any)[key],
    });
    return findHousesNear(spy, { lat: 49.83, lon: 24.0 }, 300, ["1.1", "2.1"]).then(() => {
      const box = boxAround({ lat: 49.83, lon: 24.0 }, 300);
      const strips = stripsBetween(box.minLon, box.maxLon);
      const plan = sqlite.prepare(`EXPLAIN QUERY PLAN ${statements[0]}`)
        .all(...strips, 0, 90, 0, 180, "1.1", "2.1", 0, 0, 0, 0, 1)
        .map((r) => String(r.detail)).join("\n");
      expect(plan).toContain("houses_strip");
      expect(plan).not.toContain("houses_position");
    });
  });
});
