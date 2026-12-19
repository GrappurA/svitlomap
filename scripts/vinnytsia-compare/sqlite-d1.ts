// Just enough of D1 over node:sqlite for the comparison job (prepare, bind, first, all, run, batch),
// so the PC runner uses the Worker's own code (docs/vinnytsia-compare-plan.md, «PC runner»).
import type { DatabaseSync, SQLInputValue } from "node:sqlite";

export function sqliteD1(sqlite: DatabaseSync): D1Database {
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

  return { prepare: (sql: string) => statement(sql, []), batch } as unknown as D1Database;
}
