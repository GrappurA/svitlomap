// The delete command's arguments, and its SQL against the real schema.
import { describe, expect, it } from "vitest";
import { deleteSql, listSql, parseCommand } from "../../../scripts/admin/user-places-sql.ts";
import { fakeD1 } from "./fake-d1.ts";

const ID = "user:0b6c6f2e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
const KEPT = "user:9f8e7d6c-5b4a-4c3d-9e2f-1a0b9c8d7e6f";

describe("parseCommand", () => {
  it("is local unless --remote is given", () => {
    expect(parseCommand(["list"])).toEqual({ action: "list", limit: 20, remote: false });
    expect(parseCommand(["list", "5", "--remote"]))
      .toEqual({ action: "list", limit: 5, remote: true });
    expect(parseCommand(["delete", ID])).toEqual({ action: "delete", id: ID, remote: false });
  });

  it.each([
    [[]], [["drop"]], [["delete"]], [["delete", "osm:node/1"]], [["delete", `${ID}' OR 1=1 --`]],
    [["delete", ID, ID]], [["list", "0"]], [["list", "--remot"]],
  ])("refuses %j", (args) => {
    expect(parseCommand(args)).toBeNull();
  });
});

describe("the SQL", () => {
  it("deletes one place and only its reports", () => {
    const { sqlite } = fakeD1();
    for (const id of [ID, KEPT]) {
      sqlite.prepare("INSERT INTO user_places VALUES (?, 'A', 'cafe', 49.8, 24, '[]', 'h', 't')")
        .run(id);
      sqlite.prepare(
        `INSERT INTO reports (kind, value, lat, lon, place_id, device_hash, created_at)
         VALUES ('socket', 'on', 49.8, 24, ?, 'h', 't')`,
      ).run(id);
    }
    sqlite.exec(deleteSql(ID));
    expect(sqlite.prepare(listSql(10)).all().map((row) => row.id)).toEqual([KEPT]);
    expect(sqlite.prepare("SELECT place_id FROM reports").all().map((row) => row.place_id))
      .toEqual([KEPT]);
  });
});
