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
      rows,
    };
  }

  // Like D1, a batch runs as one transaction and rolls back as a whole.
  async function batch(statements: ReturnType<typeof statement>[]) {
    sqlite.exec("BEGIN");
    try {
      const results = statements.map((s) => ({ results: s.rows() }));
      sqlite.exec("COMMIT");
      return results;
    } catch (cause) {
      sqlite.exec("ROLLBACK");
      throw cause;
    }
  }

  const db = { prepare: (sql: string) => statement(sql, []), batch } as unknown as D1Database;
  return { db, sqlite };
}
