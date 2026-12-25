// The quiet comparison of Івано-Франківськ's hours (docs/frankivsk-official-hours-plan.md, step 2).
import { SUBQUEUES } from "@svitlomap/shared";
import { describe, expect, it, vi } from "vitest";
import migration from "../migrations/0008_oeif_compare.sql?raw";
import { runCron } from "../src/cron.ts";
import { SVITLOBOT_CITIES } from "../src/svitlobot/cities.ts";
import { fakeD1 } from "./fake-d1.ts";

const NOW = new Date("2026-12-22T10:02:00Z");
const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);
const cronOf = (id: string) => SVITLOBOT_CITIES.find((one) => one.city === id)!.cron;
// The trigger may be shared: the time it was due says whose run it is.
const dueAt = (id: string) =>
  new Date(Date.UTC(2026, 11, 22, 10, SVITLOBOT_CITIES.find((one) => one.city === id)!.minute));

function setup(city = "ivano-frankivsk") {
  const { db, sqlite } = fakeD1();
  const urls: string[] = [];
  const feed = { status: 200, to: "20:00", tomorrow: false };
  // Both sources: 17:00-20:00 off for every subqueue on 22.12.
  const fetcher = async (url: string) => {
    urls.push(url);
    if (url.startsWith("https://raw.githubusercontent.com/")) {
      const slots = Array.from({ length: 24 }, (_, h) => (h >= 17 && h < 20 ? 1 : 0));
      return Response.json({
        group: url.split("/").pop()!.replace(".json", ""),
        source_updated_at: "2026-12-21T20:36:38+02:00",
        days: [{ date: "2026-12-22", slots }, { date: "2026-12-23", slots: null }],
      });
    }
    if (feed.status !== 200) return new Response("no", { status: feed.status });
    const group = new URL(url).searchParams.get("queue")!;
    const one = (eventDate: string) => ({
      eventDate, createdAt: "21.12.2026 20:35",
      queues: { [group]: [{ shutdownHours: `17:00-${feed.to}`, from: "17:00", to: feed.to, status: 1 }] },
    });
    return Response.json([one("22.12.2026"), ...(feed.tomorrow ? [one("23.12.2026")] : [])]);
  };
  const run = (now: Date) => runCron({ DB: db } as any, fetcher, now, cronOf(city), dueAt(city));
  const rows = (day = "2026-12-22") =>
    sqlite.prepare("SELECT * FROM oeif_compare WHERE day = ? ORDER BY id").all(day) as any[];
  const schedules = () => sqlite.prepare("SELECT * FROM schedules ORDER BY date").all() as any[];
  return { run, rows, schedules, urls, feed, sqlite };
}

describe("the Івано-Франківськ comparison", () => {
  it("records that both agree, with both times and the raw answers", async () => {
    const t = setup();
    await t.run(NOW);
    expect(t.rows()).toHaveLength(1);
    expect(t.rows()[0]).toMatchObject({
      summary: "same", runs: 1, error: null,
      svitlobot_updated_at: "2026-12-21 20:36", oeif_updated_at: "2026-12-21 20:35",
    });
    expect(Object.keys(JSON.parse(t.rows()[0].raw))).toEqual([...SUBQUEUES]);
    expect(t.rows("2026-12-23")[0].summary).toBe("none"); // tomorrow is not out yet
    expect(t.urls).toHaveLength(24);
  });

  it("counts runs on one row until something changes", async () => {
    const t = setup();
    await t.run(NOW);
    await t.run(later(10));
    expect(t.rows()).toHaveLength(1);
    expect(t.rows()[0]).toMatchObject({ runs: 2, last_seen_at: later(10).toISOString() });
    t.feed.to = "21:00";
    t.feed.tomorrow = true;
    await t.run(later(20));
    expect(t.rows().map((r) => [r.summary, r.runs])).toEqual([["same", 2], ["differ", 1]]);
    expect(t.rows("2026-12-23").map((r) => r.summary)).toEqual(["none", "one_missing"]);
  });

  it("records a failing feed, and users' hours are as without it", async () => {
    const t = setup();
    await t.run(NOW);
    t.feed.status = 403;
    await t.run(later(10));
    await t.run(later(20));
    expect(t.rows().map((r) => [r.summary, r.runs])).toEqual([["same", 1], ["error", 2]]);
    expect(t.rows()[1].error).toContain("HTTP 403");
    expect(t.schedules()).toHaveLength(1);
    expect(t.schedules()[0].fetched_at).toBe(later(20).toISOString());
    expect(t.sqlite.prepare("SELECT fail_count FROM city_fetch_state").get()).toEqual({ fail_count: 0 });
  });

  it("never changes the hours users see, even when the feed differs", async () => {
    const t = setup();
    t.feed.to = "23:00";
    await t.run(NOW);
    expect(JSON.parse(t.schedules()[0].groups_json)["1.1"]).toEqual([{ from: "17:00", to: "20:00" }]);
  });

  it("does not stop the run when its table is missing", async () => {
    const t = setup();
    t.sqlite.exec("DROP TABLE oeif_compare");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await t.run(NOW);
    expect(t.schedules()).toHaveLength(1);
    expect(log).toHaveBeenCalledWith("oeif compare", expect.stringContaining("oeif_compare"));
    log.mockRestore();
  });

  it("runs only for Івано-Франківськ", async () => {
    const t = setup("poltava");
    await t.run(NOW);
    expect(t.urls.some((url) => url.includes("oe.if.ua"))).toBe(false);
  });
});

describe("migration 0008", () => {
  it("gives the same table as the fresh schema and can run twice", () => {
    const shape = (s: ReturnType<typeof fakeD1>["sqlite"]) =>
      s.prepare("PRAGMA table_info(oeif_compare)").all().map((c) => [c.name, c.type, c.notnull, c.pk]);
    const old = fakeD1().sqlite;
    old.exec("DROP TABLE oeif_compare");
    old.exec(migration);
    old.exec(migration);
    expect(shape(old)).toEqual(shape(fakeD1().sqlite));
  });
});
