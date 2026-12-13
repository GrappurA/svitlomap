// Just enough of D1 over node:sqlite to run the real schema and queries.
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import schema from "../schema.sql?raw";

export function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(schema);

  function statement(sql: string, values: SQLInputValue[]) {
    const rows = () => sqlite.prepare(sql).all(...values).map((row) => ({ ...row }));
    return {
      bind: (...next: SQLInputValue[]) => statement(sql, next),
      all: async () => ({ results: rows() }),
      first: async () => rows()[0] ?? null,
      run: async () => void sqlite.prepare(sql).run(...values),
    };
  }

  const db = { prepare: (sql: string) => statement(sql, []) } as unknown as D1Database;
  return { db, sqlite };
}
