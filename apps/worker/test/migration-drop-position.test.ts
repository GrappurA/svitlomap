// migrations/0007: the old house index goes, the strip index and the houses stay.
import { describe, expect, it } from "vitest";
import migration from "../migrations/0007_drop_houses_position.sql?raw";
import { fakeD1 } from "./fake-d1.ts";

const indexes = (sqlite: ReturnType<typeof fakeD1>["sqlite"]) =>
  sqlite.prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'houses'
    AND sql IS NOT NULL`).all().map((row) => row.name);

describe("migration 0007", () => {
  it("leaves a database with houses_position like a fresh one, and can run twice", () => {
    const fresh = fakeD1().sqlite;
    const old = fakeD1().sqlite;
    old.exec("CREATE INDEX houses_position ON houses (lat, lon)");
    old.exec(`INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon)
      VALUES (1, '1', '1', '1.1', 49.84, 24.03)`);
    old.exec(migration);
    old.exec(migration);
    expect(indexes(old)).toEqual(indexes(fresh));
    expect(indexes(old)).toEqual(["houses_strip"]);
    expect(old.prepare("SELECT COUNT(*) AS n FROM houses").get()).toEqual({ n: 1 });
  });
});
