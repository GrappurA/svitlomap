// migrations/0001: alerts rebuilt with nullable positions, keeping its rows; schedule_sent added.
import { describe, expect, it } from "vitest";
import migration from "../migrations/0001_schedule_alerts.sql?raw";
import { fakeD1 } from "./fake-d1.ts";

// alerts as created before the migration (Phase 4).
const OLD_ALERTS = `
  DROP TABLE alerts;
  DROP TABLE schedule_sent;
  CREATE TABLE alerts (
    device_hash TEXT NOT NULL, line_id TEXT NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL,
    subqueues TEXT NOT NULL, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL,
    created_at TEXT NOT NULL, confirmed_at TEXT NOT NULL, PRIMARY KEY (device_hash, line_id)
  );
  CREATE INDEX alerts_position ON alerts (lat, lon);
  CREATE INDEX alerts_endpoint ON alerts (endpoint);
  CREATE INDEX alerts_confirmed ON alerts (confirmed_at);
`;

const ROWS = [
  ["h1", "a", 49.84, 24.03, '["1.1"]', "https://fcm.googleapis.com/x", "k", "s", "t1", "t2"],
  ["h2", "b", 49.85, 24.04, '["2.1","3.1"]', "https://fcm.googleapis.com/y", "k", "s", "t3", "t4"],
] as const;

const names = (sqlite: ReturnType<typeof fakeD1>["sqlite"], type: string) =>
  sqlite.prepare("SELECT name FROM sqlite_master WHERE type = ? ORDER BY name").all(type)
    .map((row) => row.name);

describe("migration 0001", () => {
  it("keeps existing alerts and allows lines without a position", () => {
    const { sqlite } = fakeD1();
    sqlite.exec(OLD_ALERTS);
    const insert = sqlite.prepare("INSERT INTO alerts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (const row of ROWS) insert.run(...row);
    expect(() => insert.run("h3", "c", null, null, "[]", "e", "k", "s", "t", "t")).toThrow();

    sqlite.exec(migration);
    const rows = sqlite.prepare("SELECT * FROM alerts ORDER BY device_hash").all()
      .map((row) => Object.values(row));
    expect(rows).toEqual(ROWS.map((row) => [...row]));
    insert.run("h3", "c", null, null, "[]", "e", "k", "s", "t", "t");
    expect(names(sqlite, "table")).toContain("schedule_sent");
    expect(names(sqlite, "index")).toEqual(expect.arrayContaining(
      ["alerts_position", "alerts_endpoint", "alerts_confirmed", "schedule_sent_time"]));
  });

  it("matches the fresh schema, and runs on it too", () => {
    const fresh = fakeD1().sqlite;
    const migrated = fakeD1().sqlite;
    migrated.exec(OLD_ALERTS);
    migrated.exec(migration);
    const shape = (sqlite: typeof fresh, table: string) =>
      sqlite.prepare(`PRAGMA table_info(${table})`).all()
        .filter((c) => c.name !== "city") // added later by 0004 (migration-city.test.ts)
        .map((c) => [c.name, c.type, c.notnull, c.pk]);
    for (const table of ["alerts", "schedule_sent"]) {
      expect(shape(migrated, table)).toEqual(shape(fresh, table));
    }
    expect(() => fresh.exec(migration)).not.toThrow();
  });
});
