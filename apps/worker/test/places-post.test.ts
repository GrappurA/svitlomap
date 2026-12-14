import { REPORT_LIMITS } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { NOW } from "./setup-api.ts";
import { DEVICE, minutes, OTHER, setupReports } from "./setup-reports.ts";

const good = { device: DEVICE, name: "  Кав’ярня  ", category: "other", lat: 49.84, lon: 24.03 };
const device = (n: number) => `0b6c6f2e-1c2d-4e5f-8a9b-${String(n).padStart(12, "0")}`;

function setupPlaces() {
  const api = setupReports();
  const add = (body: unknown = good, { ip = "203.0.113.5", now = NOW } = {}) =>
    api.call("/api/places", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify(body),
    }, now);
  const added = () => api.table("user_places").filter((row) => row.id !== "user:1");
  return { ...api, add, added };
}

describe("POST /api/places", () => {
  it("stores the place and answers with it", async () => {
    const { add, added, table } = setupPlaces();
    const { status, body } = await add();
    expect(status).toBe(201);
    expect(body).toEqual({
      id: expect.stringMatching(/^user:[0-9a-f-]{36}$/), name: "Кав’ярня", category: "other",
      lat: 49.84, lon: 24.03, openingHours: null, source: "user", subqueues: ["1.1", "2.1"],
      generator: false,
    });
    expect(added()).toHaveLength(1);
    expect(added()[0].device_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(table("rate_hits"))).not.toContain("203.0.113.5");
    expect(table("rate_hits").map((row) => row.action)).toEqual(["place", "place"]);
  });

  it("shows it in the feed at once and takes socket reports for it", async () => {
    const { add, call, post } = setupPlaces();
    const { body: place } = await add();
    const { body: feed } = await call("/api/reports");
    expect(feed.places).toContainEqual(place);
    const socket = {
      device: OTHER, phone: { lat: 49.84, lon: 24.03 }, value: "on",
      target: { type: "place", placeId: place.id },
    };
    expect((await post(socket)).status).toBe(201);
  });

  it("takes subqueues only from houses within 30 m, or none", async () => {
    const { add } = setupPlaces();
    // About 22 m and 45 m north of the houses at 49.84.
    expect((await add({ ...good, lat: 49.8402 })).body.subqueues).toEqual(["1.1", "2.1"]);
    expect((await add({ ...good, lat: 49.8404 })).body.subqueues).toEqual([]);
  });

  it.each([
    ["no object", []],
    ["an extra key", { ...good, openingHours: "24/7" }],
    ["a missing key", { device: DEVICE, name: "A", lat: 49.84, lon: 24.03 }],
    ["a bad device", { ...good, device: "abc" }],
    ["an empty name", { ...good, name: "   " }],
    ["a long name", { ...good, name: "я".repeat(61) }],
    ["a name with a line break", { ...good, name: "a\nb" }],
    ["a name with a trailing tab", { ...good, name: "a\t" }],
    ["a name with a bidi override", { ...good, name: "a‮b" }],
    ["a name that is not text", { ...good, name: 5 }],
    ["an unknown category", { ...good, category: "shop" }],
    ["a position as text", { ...good, lat: "49.84" }],
  ])("refuses %s", async (_name, body) => {
    const { add, added, table } = setupPlaces();
    const answer = await add(body);
    expect([answer.status, answer.body]).toEqual([400, { error: "bad_request" }]);
    expect(added()).toEqual([]);
    expect(table("rate_hits")).toEqual([]);
  });

  it("accepts a name of 60 characters, emoji counted once", async () => {
    const { add } = setupPlaces();
    expect((await add({ ...good, name: "☕".repeat(60) })).status).toBe(201);
    expect((await add({ ...good, name: "\u{1F50C}".repeat(60) })).status).toBe(201);
  });

  it.each([[50.45, 30.52], [49.76, 24.03], [49.84, 24.2]])(
    "refuses a point outside Lviv (%d, %d)", async (lat, lon) => {
      const { add, added } = setupPlaces();
      const answer = await add({ ...good, lat, lon });
      expect([answer.status, answer.body]).toEqual([422, { error: "outside_area" }]);
      expect(added()).toEqual([]);
    });

  it("refuses a large body and a wrong content type", async () => {
    const { add, send } = setupPlaces();
    expect((await add({ ...good, name: "x".repeat(3000) })).status).toBe(413);
    const text = await send("/api/places", {
      method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify(good),
    });
    expect(text.status).toBe(400);
  });

  it("limits a device to 5 places in 24 hours", async () => {
    const { add, added } = setupPlaces();
    for (let i = 0; i < REPORT_LIMITS.devicePlacesPerDay; i++) {
      expect((await add(good, { ip: `198.51.100.${i}` })).status).toBe(201);
    }
    const later = minutes(NOW, 23 * 60);
    const refused = await add(good, { ip: "198.51.100.99", now: later });
    expect([refused.status, refused.body]).toEqual([429, { error: "rate_limited" }]);
    expect(added()).toHaveLength(5);
    expect((await add(good, { now: minutes(NOW, 24 * 60 + 1) })).status).toBe(201);
  });

  it("limits an IP however many device IDs it makes", async () => {
    const { add, added } = setupPlaces();
    for (let i = 0; i < REPORT_LIMITS.ipPlacesPerDay; i++) {
      expect((await add({ ...good, device: device(i) })).status).toBe(201);
    }
    expect((await add({ ...good, device: device(999) })).status).toBe(429);
    expect(added()).toHaveLength(REPORT_LIMITS.ipPlacesPerDay);
    expect((await add({ ...good, device: device(999) }, { ip: "192.0.2.1" })).status).toBe(201);
  });

  it("does not count places against the report limits", async () => {
    const { add, post, report } = setupPlaces();
    for (let i = 0; i < 5; i++) await add();
    const target = { type: "building", buildingId: 77, lat: 49.84, lon: 24.03, subqueues: ["1.1"] };
    expect((await post(report(target))).status).toBe(201);
  });

  it("names POST among the allowed methods", async () => {
    const response = await setupPlaces().send("/api/places", { method: "PUT", body: "{}" });
    expect(response.headers.get("allow")).toBe("GET, POST");
  });
});
