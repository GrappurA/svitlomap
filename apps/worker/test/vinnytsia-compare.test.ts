// The Вінниця comparison job with fake sources (copies saved 2026-12-19) and the 0002 migration.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import migration from "../migrations/0002_vinnytsia_compare.sql?raw";
import type { Fetcher } from "../src/schedule/loe-client.ts";
import { runVinnytsiaCompare } from "../src/vinnytsia/compare-job.ts";
import { sqliteD1 } from "../../../scripts/vinnytsia-compare/sqlite-d1.ts";
import { httpD1 } from "../../../scripts/vinnytsia-compare/http-d1.ts";
import { fakeD1 } from "./fake-d1.ts";
import { fakeD1Api } from "./fake-d1-api.ts";

const fixture = (name: string) => readFileSync(
  new URL(`../../../packages/shared/test/fixtures/vinnytsia/${name}`, import.meta.url), "utf8");
const NOW = new Date("2026-12-19T10:20:00Z"); // 12:20 Kyiv

/** Answers both sources from the saved copies; `broken` makes a URL part fail. */
function sources(broken: string | null = null): { fetcher: Fetcher; urls: string[] } {
  const urls: string[] = [];
  const fetcher: Fetcher = async (url) => {
    urls.push(url);
    if (broken && url.includes(broken)) return new Response("no", { status: 503 });
    if (url === "https://svitlo.live/vinnitsya") {
      return new Response(fixture("svitlolive-2026-12-19.html"));
    }
    const group = /vinnytsia\/(\d\.\d)\.json$/.exec(url)?.[1];
    return new Response(fixture(`svitlobot-${group}.json`));
  };
  return { fetcher, urls };
}

const rows = (sqlite: DatabaseSync) =>
  sqlite.prepare("SELECT * FROM vinnytsia_compare ORDER BY id").all();

describe("runVinnytsiaCompare", () => {
  afterEach(() => vi.restoreAllMocks());

  it("stores today and tomorrow, and logs the 19 Dec disagreement", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    const { fetcher, urls } = sources();
    await runVinnytsiaCompare(db, fetcher, NOW);

    expect(urls).toHaveLength(13);
    const [today, tomorrow] = rows(sqlite);
    expect(today).toMatchObject({
      day: "2026-12-19", summary: "differ", error: null,
      svitlobot_updated_at: "2026-12-18T19:46:03+02:00",
      checked_at: NOW.toISOString(), last_seen_at: NOW.toISOString(),
    });
    expect(JSON.parse(today!.matches as string)["1.1"]).toBe("differ");
    expect(JSON.parse(today!.svitlolive as string)["1.1"])
      .toEqual([{ from: "08:00", to: "10:00" }, { from: "12:00", to: "16:00" },
        { from: "18:00", to: "22:00" }]);
    expect(tomorrow).toMatchObject({ day: "2026-12-20", summary: "none", svitlolive: null });
    expect(log.mock.calls[0]![0]).toMatch(/^vinnytsia compare: today differ \(differ \d+.*\) new, tomorrow none \(none 12\) new$/);
  });

  it("only moves last_seen_at when nothing changed", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    await runVinnytsiaCompare(db, sources().fetcher, NOW);
    const later = new Date(NOW.getTime() + 15 * 60_000);
    await runVinnytsiaCompare(db, sources().fetcher, later);
    const all = rows(sqlite);
    expect(all).toHaveLength(2);
    expect(all[0]).toMatchObject({ checked_at: NOW.toISOString(), last_seen_at: later.toISOString() });
  });

  it("records a failed source as error and keeps the other's data", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    await runVinnytsiaCompare(db, sources("3.1.json").fetcher, NOW);
    const [today] = rows(sqlite);
    expect(today).toMatchObject({ summary: "error", svitlobot: null, svitlobot_updated_at: null,
      error: "svitlobot: 3.1: HTTP 503" });
    expect(today!.svitlolive).not.toBeNull();
    expect(log.mock.calls[0]![0]).toContain("; svitlobot: 3.1: HTTP 503");
  });

  it("deletes rows unseen for 21 days in the first run of the hour", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    sqlite.prepare(`INSERT INTO vinnytsia_compare (day, checked_at, last_seen_at, matches, summary)
      VALUES ('2026-11-20', 'x', '2026-11-20T00:00:00.000Z', '{}', 'none')`).run();
    await runVinnytsiaCompare(db, sources().fetcher, NOW); // :20, no cleanup
    expect(rows(sqlite)).toHaveLength(3);
    await runVinnytsiaCompare(db, sources().fetcher, new Date("2026-12-19T11:00:00Z"));
    expect(rows(sqlite).map((r) => r.day)).toEqual(["2026-12-19", "2026-12-20"]);
  });
});

describe("PC runner database", () => {
  it("runs the job over node:sqlite with only migration 0002, deduplicating", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec(migration);
    await runVinnytsiaCompare(sqliteD1(sqlite), sources().fetcher, NOW);
    await runVinnytsiaCompare(sqliteD1(sqlite), sources().fetcher, new Date("2026-12-19T11:00:00Z"));
    expect(rows(sqlite).map((r) => [r.day, r.summary, r.last_seen_at])).toEqual([
      ["2026-12-19", "differ", "2026-12-19T11:00:00.000Z"],
      ["2026-12-20", "none", "2026-12-19T11:00:00.000Z"],
    ]);
  });
});

describe("migration 0002", () => {
  it("matches the fresh schema, and runs on it too", () => {
    const fresh = fakeD1().sqlite;
    const migrated = fakeD1().sqlite;
    migrated.exec("DROP TABLE vinnytsia_compare");
    migrated.exec(migration);
    const shape = (sqlite: DatabaseSync) => sqlite.prepare("PRAGMA table_info(vinnytsia_compare)")
      .all().map((c) => [c.name, c.type, c.notnull, c.pk]);
    expect(shape(migrated)).toEqual(shape(fresh));
    expect(() => fresh.exec(migration)).not.toThrow();
  });
});

describe("runVinnytsiaCompare over the D1 HTTP API", () => {
  afterEach(() => vi.restoreAllMocks());

  it("stores the same rows as the direct database, one API call per statement", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const direct = fakeD1();
    await runVinnytsiaCompare(direct.db, sources().fetcher, NOW);

    const remote = fakeD1();
    const api = fakeD1Api(remote.sqlite);
    const db = httpD1({ accountId: "a", databaseId: "d", token: "tok", fetcher: api.fetcher });
    await runVinnytsiaCompare(db, sources().fetcher, NOW);
    expect(rows(remote.sqlite)).toEqual(rows(direct.sqlite));
    expect(api.calls.length).toBeGreaterThan(2);

    // A second run only moves last_seen_at.
    await runVinnytsiaCompare(db, sources().fetcher, new Date(NOW.getTime() + 900_000));
    expect(rows(remote.sqlite)).toHaveLength(2);
  });
});
