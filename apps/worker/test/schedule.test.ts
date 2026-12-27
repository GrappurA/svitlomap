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

describe("GET /api/schedule when today is not published", () => {
  const AT = new Date("2026-12-13T12:00:00Z");
  const run = (sqlite: ReturnType<typeof setupSchedule>["sqlite"], error: string | null, minutesAgo = 5,
    city = "lviv") => sqlite.prepare(
    "INSERT INTO city_fetch_state (city, last_attempt_at, last_error) VALUES (?, ?, ?)")
    .run(city, new Date(AT.getTime() - minutesAgo * 60_000).toISOString(), error);

  it("says so", async () => {
    const { call, sqlite } = setupSchedule();
    run(sqlite, "empty");
    const { body } = await call("/api/schedule", undefined, AT);
    expect(body).toEqual({ date: "2026-12-13", ...none, notPublished: true });
  });

  it.each([
    ["the reason is a fault", "unparseable", 5],
    ["the last run was fine", null, 5],
    ["that run is an hour old", "empty", 60],
  ])("does not when %s", async (_, error, minutesAgo) => {
    const { call, sqlite } = setupSchedule();
    run(sqlite, error, minutesAgo);
    const { body } = await call("/api/schedule", undefined, AT);
    expect(body).toEqual({ date: "2026-12-13", ...none });
  });

  it("does not when today's hours are stored", async () => {
    const { call, sqlite, addSchedule } = setupSchedule();
    run(sqlite, "empty");
    addSchedule("2026-12-13", groups);
    expect((await call("/api/schedule", undefined, AT)).body).not.toHaveProperty("notPublished");
  });

  it.each(["vinnytsia", "ivano-frankivsk", "khmelnytskyi", "poltava"])("says so for %s, not for Lviv", async (city) => {
    const { call, sqlite } = setupSchedule();
    run(sqlite, "empty", 5, city);
    const { body } = await call(`/api/schedule?city=${city}`, undefined, AT);
    expect(body).toMatchObject({ groups: null, notPublished: true });
    expect((await call("/api/schedule", undefined, AT)).body).not.toHaveProperty("notPublished");
  });

  it("is not cached when that read fails", async () => {
    const { sqlite, send } = setup();
    sqlite.exec("DROP TABLE city_fetch_state");
    const response = await send("/api/schedule");
    expect(response.headers.get("cache-control")).toBe("no-store");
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
