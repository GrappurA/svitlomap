import { describe, expect, it } from "vitest";
import { NOW } from "./setup-api.ts";
import { BUILDING, DEVICE, minutes, OTHER, PHONE, setupReports } from "./setup-reports.ts";

const LINE = { type: "line", subqueues: ["1.1", "3.1"] };
const SOCKET = { type: "place", placeId: "osm:node/1" };
const FAR = { lat: 49.85, lon: 24.03 }; // about 1.1 km north

describe("POST /api/reports: targets", () => {
  it("stores a building report once per subqueue, at the building", async () => {
    const { post, report, table } = setupReports();
    const { status, body } = await post(report(BUILDING));
    expect([status, body]).toEqual([201, {}]);
    const rows = table("reports");
    expect(rows.map((r) => [r.kind, r.value, r.subqueue, r.building_id, r.lat, r.lon])).toEqual([
      ["power", "on", "1.1", 77, 49.84, 24.03], ["power", "on", "2.1", 77, 49.84, 24.03],
    ]);
  });

  it("refuses a building far from the phone", async () => {
    const { post, report } = setupReports();
    expect((await post(report(BUILDING, { phone: FAR }))).body).toEqual({ error: "too_far" });
    expect((await post(report(BUILDING, { phone: FAR }))).status).toBe(403);
  });

  it.each([[["4.1"]], [["1.1", "3.1"]]])(
    "refuses subqueues %j with no listed house near the building", async (subqueues) => {
      const { post, report, table } = setupReports();
      const { status, body } = await post(report({ ...BUILDING, subqueues }));
      expect([status, body]).toEqual([404, { error: "not_found" }]);
      expect(table("reports")).toEqual([]);
    });

  it("stores a grey building as one row with no subqueue", async () => {
    const { post, report, table } = setupReports();
    const target = { ...BUILDING, lat: 49.8407, lon: 24.031, subqueues: [] };
    expect((await post(report(target, { value: "off" }))).status).toBe(201);
    expect(table("reports").map((r) => [r.subqueue, r.building_id, r.lat, r.lon, r.value]))
      .toEqual([[null, 77, 49.8407, 24.031, "off"]]);
  });

  it("stores a line report at the nearest listed house, for the line's subqueues there", async () => {
    const { post, report, table } = setupReports();
    expect((await post(report(LINE))).status).toBe(201);
    expect(table("reports").map((r) => [r.subqueue, r.building_id, r.lat, r.lon]))
      .toEqual([["1.1", null, 49.84, 24.03]]);
  });

  it("refuses a line with no listed house within reach", async () => {
    const { post, report } = setupReports();
    const { status, body } = await post(report({ type: "line", subqueues: ["5.2"] }));
    expect([status, body]).toEqual([404, { error: "not_found" }]);
    expect((await post(report(LINE, { phone: { lat: 49.81, lon: 24.03 } }))).status).toBe(404);
  });

  it("stores socket reports for imported and user places", async () => {
    const { post, report, table } = setupReports();
    expect((await post(report(SOCKET))).status).toBe(201);
    expect((await post(report({ type: "place", placeId: "user:1" }, { value: "off" }))).status)
      .toBe(201);
    expect(table("reports").map((r) => [r.kind, r.place_id, r.value, r.subqueue, r.lat]))
      .toEqual([["socket", "osm:node/1", "on", null, 49.84], ["socket", "user:1", "off", null, 49.8401]]);
  });

  it("refuses unknown and far places", async () => {
    const { post, report } = setupReports();
    expect((await post(report({ type: "place", placeId: "osm:node/9" }))).status).toBe(404);
    expect((await post(report({ type: "place", placeId: "overture:2" }))).status).toBe(403);
  });
});

describe("POST /api/reports: privacy", () => {
  it("keeps neither the phone position, the device ID nor the IP", async () => {
    const { post, report, table } = setupReports();
    const phone = { lat: 49.84037, lon: 24.03011 };
    await post(report(BUILDING, { phone }), { ip: "198.51.100.77" });
    await post(report(LINE, { phone, device: OTHER }), { ip: "198.51.100.77" });
    const stored = JSON.stringify([table("reports"), table("rate_hits"), table("ip_salts")]);
    for (const secret of ["49.84037", "24.03011", DEVICE, OTHER, "198.51.100.77"]) {
      expect(stored).not.toContain(secret);
    }
    const hashes = table("rate_hits").map((r) => r.key);
    expect(new Set(hashes).size).toBe(3); // two devices, one IP
  });
});

describe("POST /api/reports: limits", () => {
  it("allows one report per spot per device in 5 minutes", async () => {
    const { post, report } = setupReports();
    expect((await post(report(BUILDING))).status).toBe(201);
    const again = await post(report(BUILDING, { value: "off" }), { now: minutes(NOW, 4) });
    expect([again.status, again.body]).toEqual([429, { error: "rate_limited" }]);
    // The same subqueue from a saved line, within reach, is the same spot.
    expect((await post(report(LINE), { now: minutes(NOW, 4) })).status).toBe(429);
    // Another device, or the same one later, may.
    expect((await post(report(BUILDING, { device: OTHER }))).status).toBe(201);
    expect((await post(report(BUILDING), { now: minutes(NOW, 5.1) })).status).toBe(201);
  });

  it("treats other subqueues and other grey buildings as other spots", async () => {
    const { sqlite, post, report } = setupReports();
    sqlite.exec("INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon) VALUES (1, '2', '2', '6.2', 49.8402, 24.03)");
    expect((await post(report({ ...BUILDING, subqueues: ["1.1"] }))).status).toBe(201);
    expect((await post(report({ ...BUILDING, buildingId: 78, subqueues: ["6.2"] }))).status).toBe(201);
    expect((await post(report({ ...BUILDING, buildingId: 5, subqueues: [] }))).status).toBe(201);
    expect((await post(report({ ...BUILDING, buildingId: 6, subqueues: [] }))).status).toBe(201);
    expect((await post(report({ ...BUILDING, buildingId: 6, subqueues: [] }))).status).toBe(429);
  });

  it("caps a device at 10 accepted reports an hour; several subqueues count once", async () => {
    const { post, report, table } = setupReports();
    expect((await post(report(BUILDING))).status).toBe(201);
    expect((await post(report({ type: "place", placeId: "osm:node/9" }))).status).toBe(404);
    for (let i = 1; i < 10; i++) {
      expect((await post(report(SOCKET), { now: minutes(NOW, i) })).status).toBe(201);
    }
    expect((await post(report(SOCKET), { now: minutes(NOW, 10) })).status).toBe(429);
    expect(table("reports")).toHaveLength(11);
    expect((await post(report(SOCKET), { now: minutes(NOW, 61) })).status).toBe(201);
  });

  it("caps an IP at 30 an hour, whatever the device", async () => {
    const { post, report } = setupReports();
    const device = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
    for (let i = 0; i < 30; i++) {
      expect((await post(report(SOCKET, { device: device(i) }))).status).toBe(201);
    }
    expect((await post(report(SOCKET, { device: device(31) }))).status).toBe(429);
    expect((await post(report(SOCKET, { device: device(31) }), { ip: "203.0.113.6" })).status)
      .toBe(201);
  });
});
