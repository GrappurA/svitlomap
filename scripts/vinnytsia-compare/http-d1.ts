// The same small D1 surface as sqlite-d1.ts (prepare, bind, first, all, run) over Cloudflare's D1 HTTP
// API, so the GitHub Actions runner writes to the live database (docs/vinnytsia-compare-plan.md,
// «GitHub Actions runner»). The token goes only into the Authorization header, never into an error.
type Param = string | number | null;
type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

interface ApiAnswer {
  success?: boolean;
  errors?: { code?: number; message?: string }[];
  result?: { results?: Record<string, unknown>[]; success?: boolean }[];
}

export interface HttpD1Options {
  accountId: string;
  databaseId: string;
  token: string;
  fetcher?: Fetcher;
}

export function httpD1({ accountId, databaseId, token, fetcher = fetch }: HttpD1Options): D1Database {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;

  async function query(sql: string, params: Param[]): Promise<Record<string, unknown>[]> {
    const response = await fetcher(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql, params }),
    });
    const answer = (await response.json().catch(() => null)) as ApiAnswer | null;
    const reasons = (answer?.errors ?? []).map((e) => e.message ?? e.code).join("; ");
    if (!response.ok) throw new Error(`D1 API HTTP ${response.status}${reasons ? `: ${reasons}` : ""}`);
    if (!answer?.success) throw new Error(`D1 API failed${reasons ? `: ${reasons}` : ""}`);
    return answer.result?.[0]?.results ?? [];
  }

  function statement(sql: string, params: Param[]) {
    return {
      bind: (...next: Param[]) => statement(sql, next),
      all: async () => ({ results: await query(sql, params) }),
      first: async () => (await query(sql, params))[0] ?? null,
      run: async () => void (await query(sql, params)),
    };
  }

  return { prepare: (sql: string) => statement(sql, []) } as unknown as D1Database;
}
