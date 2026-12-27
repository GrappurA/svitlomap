import { describe, expect, it, vi } from "vitest";
import { runCron } from "../src/cron.ts";
import { NOW } from "./setup-api.ts";
import { BUILDING, minutes, OTHER, setupReports } from "./setup-reports.ts";

vi.spyOn(console, "warn").mockImplementation(() => {});

const SOCKET = { type: "place", placeId: "osm:node/1" };

describe("GET /api/reports", () => {
  it("answers reports that can still count, devices as numbers, and user places", async () => {
    const { post, report, send } = setupReports();
    await post(report(SOCKET), { now: minutes(NOW, -200) });                // too old
    await post(report(SOCKET, { value: "off" }), { now: minutes(NOW, -170) });
    await post(report(BUILDING), { now: minutes(NOW, -61) });               // too old
    await post(report({ ...BUILDING, subqueues: ["1.1"] }), { now: minutes(NOW, -30) });
    await post(report(BUILDING, { device: OTHER, value: "off" }), { now: minutes(NOW, -10) });

    const response = await send("/api/reports", undefined, NOW);
    expect(response.headers.get("cache-control")).toBe("public, max-age=30");
    const at = (n: number) => minutes(NOW, n).toISOString();
    const power = (subqueue: string, value: string, device: number, n: number) =>
      ({ subqueue, buildingId: 77, lat: 49.84, lon: 24.03, value, device, at: at(n) });
    expect(await response.json()).toEqual({
      power: [power("1.1", "off", 1, -10), power("2.1", "off", 1, -10), power("1.1", "on", 2, -30)],
      sockets: [{ placeId: "osm:node/1", value: "off", at: at(-170) }],
      crowds: [],
      places: [{
        id: "user:1", name: "Нова", category: "other", lat: 49.8401, lon: 24.0301,
        openingHours: null, source: "user", subqueues: ["4.2"], generator: false,
      }],
    });
  });

  it("answers an empty feed", async () => {
    const { sqlite, call } = setupReports();
    sqlite.exec("DELETE FROM user_places");
    expect((await call("/api/reports")).body).toEqual({ power: [], sockets: [], crowds: [], places: [] });
  });

  it("drops unreadable stored subqueues of a user place", async () => {
    const { sqlite, call } = setupReports();
    sqlite.exec(`UPDATE user_places SET subqueues = 'oops'`);
    expect((await call("/api/reports")).body.places[0].subqueues).toEqual([]);
  });
});

describe("cron cleanup", () => {
  async function filled(at: Date) {
    const api = setupReports();
    await api.post(api.report(SOCKET), { now: at });
    return api;
  }

  it("deletes reports, rate rows and salts after 24 hours, keeping newer ones", async () => {
    const { sqlite, db, post, report, table } = await filled(minutes(NOW, -25 * 60));
    await post(report(SOCKET, { device: OTHER }), { now: minutes(NOW, -60) });
    const fetcher = async () => Response.json({ rawHtml: "" });
    await runCron({ DB: db }, fetcher, NOW);
    expect(table("reports")).toHaveLength(1);
    expect(table("rate_hits")).toHaveLength(2);
    expect(table("ip_salts")).toHaveLength(1);
    expect(sqlite.prepare("SELECT * FROM fetch_state").all()).toHaveLength(1);
  });

  it("cleans up only in the first run of an hour", async () => {
    const { db, table } = await filled(minutes(NOW, -25 * 60));
    const fetcher = async () => Response.json({ rawHtml: "" });
    await runCron({ DB: db }, fetcher, minutes(NOW, 10));
    await runCron({ DB: db }, fetcher, minutes(NOW, 50));
    expect(table("reports")).toHaveLength(1);
    await runCron({ DB: db }, fetcher, new Date(minutes(NOW, 60).getTime() + 45_000));
    expect(table("reports")).toEqual([]);
  });

  it("cleans up even when the schedule update throws", async () => {
    const { db, table } = await filled(minutes(NOW, -25 * 60));
    const failing = {
      batch: db.batch.bind(db),
      prepare: (sql: string) => {
        if (sql.includes("fetch_state")) throw new Error("db down");
        return db.prepare(sql);
      },
    } as D1Database;
    await expect(runCron({ DB: failing }, async () => { throw new Error("offline"); }, NOW))
      .rejects.toThrow("db down");
    expect(table("reports")).toEqual([]);
    expect(table("rate_hits")).toEqual([]);
  });
});
