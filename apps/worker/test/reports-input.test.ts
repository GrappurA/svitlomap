import { describe, expect, it } from "vitest";
import { NOW } from "./setup-api.ts";
import { BUILDING, DEVICE, PHONE, setupReports } from "./setup-reports.ts";

const good = { device: DEVICE, phone: PHONE, value: "on", target: BUILDING };

describe("POST /api/reports: refused input", () => {
  it.each([
    ["no object", []],
    ["null", null],
    ["an extra key", { ...good, lat: 1 }],
    ["a missing key", { device: DEVICE, phone: PHONE, value: "on" }],
    ["a device that is not a UUID", { ...good, device: "abc" }],
    ["a device that is not a v4 UUID", { ...good, device: DEVICE.replace("-4e5f", "-1e5f") }],
    ["a phone as text", { ...good, phone: { lat: "49.84", lon: 24.03 } }],
    ["a phone out of range", { ...good, phone: { lat: 91, lon: 24.03 } }],
    ["a phone with an extra key", { ...good, phone: { ...PHONE, accuracy: 5 } }],
    ["another value", { ...good, value: "maybe" }],
    ["an unknown target", { ...good, target: { type: "street" } }],
    ["an unknown subqueue", { ...good, target: { ...BUILDING, subqueues: ["7.1"] } }],
    ["repeated subqueues", { ...good, target: { ...BUILDING, subqueues: ["1.1", "1.1"] } }],
    ["a fractional building", { ...good, target: { ...BUILDING, buildingId: 1.5 } }],
    ["a negative building", { ...good, target: { ...BUILDING, buildingId: -1 } }],
    ["a building with no position", { ...good, target: { ...BUILDING, lat: null } }],
    ["a line with no subqueue", { ...good, target: { type: "line", subqueues: [] } }],
    ["a line with a building id", { ...good, target: { type: "line", subqueues: ["1.1"], buildingId: 1 } }],
    ["a place id with spaces", { ...good, target: { type: "place", placeId: "osm: 1" } }],
    ["a long place id", { ...good, target: { type: "place", placeId: "x".repeat(101) } }],
    ["a place id as a number", { ...good, target: { type: "place", placeId: 1 } }],
  ])("refuses %s", async (_name, body) => {
    const { post, table } = setupReports();
    const { status, body: answer } = await post(body);
    expect([status, answer]).toEqual([400, { error: "bad_request" }]);
    expect(table("reports")).toEqual([]);
    expect(table("rate_hits")).toEqual([]);
  });

  it.each(["{", "", "1e999", '"text"'])("refuses the body %j", async (text) => {
    expect((await setupReports().post(text)).status).toBe(400);
  });

  it.each(["text/plain", "application/x-www-form-urlencoded", "application/jsonx"])(
    "refuses the content type %s", async (type) => {
      expect((await setupReports().post(good, { type })).status).toBe(400);
    });

  it("accepts a JSON content type with a charset", async () => {
    const { post } = setupReports();
    expect((await post(good, { type: "application/json; charset=utf-8" })).status).toBe(201);
  });

  it("refuses a large body, whether or not it declares its length", async () => {
    const { send, post } = setupReports();
    const big = JSON.stringify({ ...good, pad: "x".repeat(3000) });
    expect((await post(big)).status).toBe(413);
    const declared = await send("/api/reports", {
      method: "POST", body: big,
      headers: { "content-type": "application/json", "content-length": String(big.length) },
    });
    expect(declared.status).toBe(413);
    const bytes = new TextEncoder().encode(big);
    const stream = new ReadableStream({
      start(controller) {
        for (let i = 0; i < bytes.length; i += 500) controller.enqueue(bytes.slice(i, i + 500));
        controller.close();
      },
    });
    const streamed = await send("/api/reports", {
      method: "POST", body: stream, duplex: "half",
      headers: { "content-type": "application/json" },
    } as RequestInit);
    expect([streamed.status, await streamed.json()]).toEqual([413, { error: "too_large" }]);
  });

  it("answers other methods with 405", async () => {
    const response = await setupReports().send("/api/reports", { method: "PUT", body: "{}" }, NOW);
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, POST");
  });
});
