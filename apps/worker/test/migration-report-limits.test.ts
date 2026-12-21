// migrations/0005: the table of report tries and the strip index, for a database made before them.
import { describe, expect, it } from "vitest";
import migration from "../migrations/0005_report_limits.sql?raw";
import { fakeD1 } from "./fake-d1.ts";

const shape = (sqlite: ReturnType<typeof fakeD1>["sqlite"], table: string) =>
  sqlite.prepare(`PRAGMA table_info(${table})`).all()
    .map((c) => [c.name, c.type, c.notnull, c.dflt_value, c.pk]);
const indexSql = (sqlite: ReturnType<typeof fakeD1>["sqlite"], name: string) =>
  String((sqlite.prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
    .get(name) as any)?.sql).replace(/\s+/g, " ");

describe("migration 0005", () => {
  it("gives the same table and index as the fresh schema, and keeps the old index and rows", () => {
    const fresh = fakeD1().sqlite;
    const old = fakeD1().sqlite;
    old.exec("DROP TABLE rate_tries; DROP INDEX houses_strip;");
    old.exec("CREATE INDEX houses_position ON houses (lat, lon)");
    old.exec(`INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon)
      VALUES (1, '1', '1', '1.1', 49.84, 24.03)`);
    old.exec(migration);
    expect(shape(old, "rate_tries")).toEqual(shape(fresh, "rate_tries"));
    expect(indexSql(old, "houses_strip")).toEqual(indexSql(fresh, "houses_strip"));
    expect(indexSql(old, "houses_position")).toContain("CREATE INDEX"); // stays until 0007
    expect(old.prepare("SELECT COUNT(*) AS n FROM houses").get()).toEqual({ n: 1 });
  });

  it("can run twice", () => {
    const { sqlite } = fakeD1();
    sqlite.exec(migration);
    sqlite.exec(migration);
  });
});
