// Free seats reports through the API: stored, returned, limited, and never a power report.
import { describe, expect, it } from "vitest";
import { acceptReport } from "../src/reports/accept.ts";
import { parseReportRequest } from "../src/reports/validate.ts";
import { NOW } from "./setup-api.ts";
import { minutes, PHONE, setupReports } from "./setup-reports.ts";

const CROWD = { type: "crowd", placeId: "osm:node/1" };
const FAR = { lat: 49.85, lon: 24.03 };

describe("POST /api/reports: free seats", () => {
  it("stores one row of kind crowd at the place", async () => {
    const { post, report, table } = setupReports();
    expect((await post(report(CROWD, { value: "off" }))).status).toBe(201);
    expect(table("reports").map((r) => [r.kind, r.value, r.place_id, r.subqueue, r.lat, r.lon]))
      .toEqual([["crowd", "off", "osm:node/1", null, 49.84, 24.03]]);
  });

  it("asks for the same nearness and a known place", async () => {
    const { post, report, table } = setupReports();
    expect((await post(report(CROWD, { phone: FAR }))).body).toEqual({ error: "too_far" });
    expect((await post(report({ type: "crowd", placeId: "osm:node/9" }))).body)
      .toEqual({ error: "not_found" });
    expect(table("reports")).toEqual([]);
  });

  it("shares the hourly limit with other reports", async () => {
    const { post, report } = setupReports();
    for (let n = 0; n < 10; n++) {
      const target = { ...CROWD, type: n % 2 ? "place" : "crowd" };
      expect((await post(report(target), { now: minutes(NOW, n) })).status).toBe(201);
    }
    expect((await post(report(CROWD), { now: minutes(NOW, 20) })).body)
      .toEqual({ error: "rate_limited" });
  });

  it("gives no power spots, so no return alert is sent", async () => {
    const { db } = setupReports();
    const request = parseReportRequest({
      device: "0b6c6f2e-1c2d-4e5f-8a9b-0c1d2e3f4a5b", phone: PHONE, value: "on", target: CROWD,
    })!;
    expect(await acceptReport(db, request, { deviceHash: "d", ipHash: "i" }, NOW)).toEqual([]);
  });
});

describe("GET /api/reports: free seats", () => {
  it("answers them apart from sockets and power, for 45 minutes", async () => {
    const { post, report, call } = setupReports();
    await post(report(CROWD, { value: "off" }), { now: minutes(NOW, -46) });
    await post(report(CROWD, { value: "on" }), { now: minutes(NOW, -44) });
    const { body } = await call("/api/reports");
    expect(body.crowds).toEqual(
      [{ placeId: "osm:node/1", value: "on", at: minutes(NOW, -44).toISOString() }]);
    expect([body.sockets, body.power]).toEqual([[], []]);
  });
});
