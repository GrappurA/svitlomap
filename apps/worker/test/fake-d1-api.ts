// A fake of Cloudflare's D1 HTTP query endpoint over node:sqlite: records the calls it gets.
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

export interface ApiCall { url: string; init: RequestInit; body: { sql: string; params: SQLInputValue[] } }

export function fakeD1Api(sqlite: DatabaseSync) {
  const calls: ApiCall[] = [];
  const fetcher = async (url: string, init: RequestInit): Promise<Response> => {
    const body = JSON.parse(init.body as string) as ApiCall["body"];
    calls.push({ url, init, body });
    const results = sqlite.prepare(body.sql).all(...body.params).map((row) => ({ ...row }));
    return Response.json({ success: true, errors: [], result: [{ success: true, results }] });
  };
  return { fetcher, calls };
}
