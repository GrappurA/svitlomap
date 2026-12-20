// F1: every report try is counted (30 an hour per phone, 90 per network), an area check comes
// before any database read, and the house lookup uses the strip index (docs/audit-fixes-plan.md).
import { describe, expect, it } from "vitest";
import { countTry } from "../src/db/rate-tries.ts";
import { deleteOldData } from "../src/db/cleanup.ts";
import { handleRequest } from "../src/http/router.ts";
import { NOW } from "./setup-api.ts";
import { BUILDING, minutes, setupReports } from "./setup-reports.ts";

const NOT_LISTED = { ...BUILDING, subqueues: ["4.1"] }; // refused: not_found
const tries = (sqlite: any) => sqlite.prepare("SELECT key, tries FROM rate_tries").all() as any[];

const randomUUID = () => crypto.randomUUID();

describe("POST /api/reports: the area check", () => {
  it.each([
    ["a phone outside the cities", { phone: { lat: 48.5, lon: 24.03 } }, BUILDING],
    ["a building outside the cities", {}, { ...BUILDING, lat: 55, lon: 24.03 }],
    ["a phone at the pole", { phone: { lat: 89.9, lon: 24 } }, { type: "line", subqueues: ["1.1"] }],
    ["a saved line from a phone outside", { phone: { lat: 0, lon: 0 } }, { type: "line", subqueues: ["1.1"] }],
    ["a socket from a phone outside", { phone: { lat: 50.5, lon: 24 } }, { type: "place", placeId: "osm:node/1" }],
  ])("refuses %s with no database read", async (_, extra, target) => {
    const api = setupReports();
    let reads = 0;
    const counting = new Proxy(api.db, {
      get: (db, key) => key === "prepare" ? (sql: string) => { reads++; return db.prepare(sql); } : (db as any)[key],
    });
    const response = await handleRequest(new Request("https://x/api/reports", {
      method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.5" },
      body: JSON.stringify(api.report(target, extra)),
    }), { DB: counting }, NOW);
    expect([response.status, await response.json()]).toEqual([422, { error: "outside_area" }]);
    expect(reads).toBe(0);
    expect(api.table("rate_hits")).toEqual([]);
    expect(api.table("ip_salts")).toEqual([]);
  });
});

describe("POST /api/reports: counting tries", () => {
  it("counts refused tries, and a phone over 30 an hour is refused even for a good report", async () => {
    const { post, report, sqlite, table } = setupReports();
    for (let n = 0; n < 30; n++) {
      expect((await post(report(NOT_LISTED))).status).toBe(404);
    }
    expect(table("rate_hits")).toEqual([]); // refused tries do not use the caps on accepted reports
    const good = await post(report(BUILDING));
    expect([good.status, good.body]).toEqual([429, { error: "rate_limited" }]);
    expect(table("reports")).toEqual([]);
    // The phone stops at 30; the network (checked first) also counted the refused 31st.
    expect(tries(sqlite).map((r) => r.tries).sort()).toEqual([30, 31]);
  });

  it("does not use up the accepted-report caps with wrong tries", async () => {
    const { post, report } = setupReports();
    for (let n = 0; n < 12; n++) await post(report(NOT_LISTED));
    expect((await post(report(BUILDING))).status).toBe(201);
  });

  it("writes nothing for a try refused by the network limit", async () => {
    const { post, report, sqlite } = setupReports();
    for (let n = 0; n < 90; n++) await post(report(NOT_LISTED, { device: randomUUID() }));
    const before = JSON.stringify(tries(sqlite));
    for (let n = 0; n < 5; n++) expect((await post(report(NOT_LISTED))).status).toBe(429);
    expect(JSON.stringify(tries(sqlite))).toBe(before);
  });

  it("limits a network to 90 tries, and made-up phone IDs then cost nothing", async () => {
    const { post, report, sqlite } = setupReports();
    for (let n = 0; n < 90; n++) {
      expect((await post(report(NOT_LISTED, { device: randomUUID() }))).status).toBe(404);
    }
    const rowsBefore = tries(sqlite).length; // 90 phones and the network
    expect(rowsBefore).toBe(91);
    for (let n = 0; n < 20; n++) {
      expect((await post(report(BUILDING, { device: randomUUID() }))).status).toBe(429);
    }
    expect(tries(sqlite)).toHaveLength(rowsBefore);
    // Another network is not affected.
    expect((await post(report(BUILDING), { ip: "198.51.100.9" })).status).toBe(201);
  });

  it("starts again the next hour", async () => {
    const { post, report } = setupReports();
    for (let n = 0; n < 31; n++) await post(report(NOT_LISTED));
    expect((await post(report(BUILDING))).status).toBe(429);
    expect((await post(report(BUILDING), { now: minutes(NOW, 60) })).status).toBe(201);
  });

  it("lets parallel tries through only up to the limit", async () => {
    const { db } = setupReports();
    const results = await Promise.all(
      Array.from({ length: 50 }, () => countTry(db, "k", 30, NOW)));
    expect(results.filter(Boolean)).toHaveLength(30);
  });

  it("keeps the counters of two phones apart", async () => {
    const { post, report } = setupReports();
    for (let n = 0; n < 30; n++) await post(report(NOT_LISTED));
    expect((await post(report(BUILDING, { device: randomUUID() }))).status).toBe(201);
  });

  it("deletes old counters in the hourly cleanup", async () => {
    const { db, sqlite } = setupReports();
    await countTry(db, "old", 30, new Date(NOW.getTime() - 3 * 3_600_000));
    await countTry(db, "new", 30, NOW);
    await deleteOldData(db, NOW);
    expect(tries(sqlite).map((r) => r.key)).toEqual(["new"]);
  });
});
