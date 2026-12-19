// migrations/0004: a city on streets, houses, alerts and schedules; existing rows are Lviv's.
import { describe, expect, it } from "vitest";
import migration from "../migrations/0004_city.sql?raw";
import { fakeD1 } from "./fake-d1.ts";

// The four tables as they were before the migration.
const OLD = `
  DROP TABLE streets; DROP TABLE houses; DROP TABLE alerts; DROP TABLE schedules;
  DROP TABLE city_fetch_state;
  CREATE TABLE streets (id INTEGER PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL,
    search TEXT NOT NULL);
  CREATE TABLE houses (street_id INTEGER NOT NULL, house TEXT NOT NULL, house_key TEXT NOT NULL,
    subqueue TEXT NOT NULL, lat REAL, lon REAL, PRIMARY KEY (street_id, house_key, subqueue));
  CREATE TABLE alerts (device_hash TEXT NOT NULL, line_id TEXT NOT NULL, lat REAL, lon REAL,
    subqueues TEXT NOT NULL, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL,
    created_at TEXT NOT NULL, confirmed_at TEXT NOT NULL, PRIMARY KEY (device_hash, line_id));
  CREATE TABLE schedules (date TEXT PRIMARY KEY, source_updated_at TEXT, fetched_at TEXT NOT NULL,
    groups_json TEXT NOT NULL);
`;

const shape = (sqlite: ReturnType<typeof fakeD1>["sqlite"], table: string) =>
  sqlite.prepare(`PRAGMA table_info(${table})`).all()
    .map((c) => [c.name, c.type, c.notnull, c.dflt_value, c.pk]);

describe("migration 0004", () => {
  it("keeps every row as Lviv's and lets another city hold the same date", () => {
    const { sqlite } = fakeD1();
    sqlite.exec(OLD);
    sqlite.exec(`INSERT INTO streets VALUES (1, 'Зелена', 'вул.', 'зелена');
      INSERT INTO houses VALUES (1, '1', '1', '1.1', 49.8, 24.0);
      INSERT INTO alerts VALUES ('h', 'a', NULL, NULL, '["1.1"]', 'e', 'k', 's', 't', 't');
      INSERT INTO schedules VALUES ('2026-12-19', '2026-12-19 08:00', 'f', '{}');`);
    sqlite.exec(migration);
    for (const table of ["streets", "houses", "alerts", "schedules"]) {
      expect(sqlite.prepare(`SELECT city FROM ${table}`).all()).toEqual([{ city: "lviv" }]);
    }
    expect(sqlite.prepare("SELECT source_updated_at AS s FROM schedules").get())
      .toEqual({ s: "2026-12-19 08:00" });
    sqlite.exec(`INSERT INTO schedules (city, date, fetched_at, groups_json)
      VALUES ('vinnytsia', '2026-12-19', 'f', '{}')`);
    expect(sqlite.prepare("SELECT COUNT(*) AS n FROM schedules").get()).toEqual({ n: 2 });
  });

  it("gives the same tables as the fresh schema", () => {
    const fresh = fakeD1().sqlite;
    const migrated = fakeD1().sqlite;
    migrated.exec(OLD);
    migrated.exec(migration);
    for (const table of ["streets", "houses", "alerts", "schedules", "city_fetch_state"]) {
      expect(shape(migrated, table)).toEqual(shape(fresh, table));
    }
  });
});
