import { SUBQUEUES } from "@svitlomap/shared";
import { describe, expect, it, vi } from "vitest";
import { setup, setupSchedule } from "./setup-api.ts";

vi.spyOn(console, "error").mockImplementation(() => {});

const groups = JSON.stringify(Object.fromEntries(SUBQUEUES.map((g) => [g, []])));
const none = { groups: null, sourceUpdatedAt: null, fetchedAt: null };

describe("GET /api/schedule", () => {
  it("returns today's schedule however old", async () => {
    const { call, addSchedule } = setupSchedule();
    addSchedule("2026-12-13", groups);
    expect(await call("/api/schedule", undefined, new Date("2026-12-13T20:00:00Z"))).toEqual({
      status: 200,
      body: {
        date: "2026-12-13",
        groups: JSON.parse(groups),
        sourceUpdatedAt: "2026-12-13 14:01",
        fetchedAt: "2026-12-13T12:00:00.000Z",
      },
    });
  });

  it("has no groups without today's schedule, by the Kyiv date", async () => {
    const { call, addSchedule } = setupSchedule();
    addSchedule("2026-12-13", groups);
    const { body } = await call("/api/schedule", undefined, new Date("2026-12-13T22:30:00Z"));
    expect(body).toEqual({ date: "2026-12-14", ...none });
  });

  it("has no groups when the schedule is damaged", async () => {
    const { call, addSchedule } = setupSchedule();
    addSchedule("2026-12-13", "{broken");
    expect(await call("/api/schedule")).toEqual({
      status: 200, body: { date: "2026-12-13", ...none },
    });
  });

  it("answers without groups, uncached, when the database fails", async () => {
    const { sqlite, send } = setup();
    sqlite.exec("DROP TABLE schedules");
    const response = await send("/api/schedule");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ date: "2026-12-13", ...none });
  });
});

describe("cache headers", () => {
  it.each([
    ["/api/schedule", "public, max-age=60"],
    ["/api/address?street=2&house=7", "public, max-age=300"],
    ["/api/streets?q=a", "public, max-age=3600"],
    ["/api/places?bbox=23,49,25,51", "public, max-age=3600"],
    ["/api/address?street=1&house=40", "no-store"],
    ["/api/places", "no-store"],
    ["/api/nope", "no-store"],
  ])("%s sends %s", async (path, expected) => {
    expect((await setup().send(path)).headers.get("cache-control")).toBe(expected);
  });
});
