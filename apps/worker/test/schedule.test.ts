import { SUBQUEUES } from "@svitlomap/shared";
import { describe, expect, it, vi } from "vitest";
import { setup, setupSchedule } from "./setup-api.ts";

vi.spyOn(console, "error").mockImplementation(() => {});

const groups = JSON.stringify(Object.fromEntries(SUBQUEUES.map((g) => [g, []])));
const none = { groups: null, sourceUpdatedAt: null, fetchedAt: null, tomorrow: null };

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
        tomorrow: null,
      },
    });
  });

  it("adds tomorrow once it is stored, in the same answer", async () => {
    const { call, addSchedule } = setupSchedule();
    const later = JSON.stringify(Object.fromEntries(SUBQUEUES.map((g) => [g, g === "1.1" ? null : []])));
    addSchedule("2026-12-13", groups);
    addSchedule("2026-12-14", later);
    const { body } = await call("/api/schedule", undefined, new Date("2026-12-13T20:00:00Z"));
    expect(body.groups).toEqual(JSON.parse(groups));
    expect(body.tomorrow).toEqual({
      date: "2026-12-14", groups: JSON.parse(later), sourceUpdatedAt: "2026-12-14 14:01",
    });
    // Just after midnight in Kyiv, that copy is today and there is no tomorrow yet.
    const next = await call("/api/schedule", undefined, new Date("2026-12-13T22:30:00Z"));
    expect(next.body).toMatchObject({ date: "2026-12-14", groups: JSON.parse(later), tomorrow: null });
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
    ["/api/houses?street=1", "public, max-age=3600"],
    ["/api/address?street=1&house=40", "no-store"],
    ["/api/places", "no-store"],
    ["/api/nope", "no-store"],
  ])("%s sends %s", async (path, expected) => {
    expect((await setup().send(path)).headers.get("cache-control")).toBe(expected);
  });
});
