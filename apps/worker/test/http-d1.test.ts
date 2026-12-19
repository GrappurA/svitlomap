// scripts/vinnytsia-compare/http-d1.ts against a fake of Cloudflare's D1 HTTP API.
import { describe, expect, it } from "vitest";
import { httpD1 } from "../../../scripts/vinnytsia-compare/http-d1.ts";

const TOKEN = "secret-token-123";
const options = (fetcher: (url: string, init: RequestInit) => Promise<Response>) =>
  ({ accountId: "acc1", databaseId: "db1", token: TOKEN, fetcher });
const ok = (results: unknown[]) =>
  Response.json({ success: true, errors: [], result: [{ success: true, results }] });

describe("httpD1", () => {
  it("posts sql and params with the bearer token to the query URL", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const db = httpD1(options(async (url, init) => { seen = { url, init }; return ok([]); }));
    await db.prepare("UPDATE t SET a = ? WHERE b = ?").bind("x", 5).run();
    expect(seen!.url).toBe("https://api.cloudflare.com/client/v4/accounts/acc1/d1/database/db1/query");
    expect(seen!.init.method).toBe("POST");
    expect((seen!.init.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(JSON.parse(seen!.init.body as string)).toEqual({ sql: "UPDATE t SET a = ? WHERE b = ?", params: ["x", 5] });
  });

  it("reads rows from result[0].results for first and all", async () => {
    const db = httpD1(options(async () => ok([{ id: 1 }, { id: 2 }])));
    expect(await db.prepare("SELECT id FROM t").first()).toEqual({ id: 1 });
    expect((await db.prepare("SELECT id FROM t").all()).results).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it("first gives null when there are no rows", async () => {
    const db = httpD1(options(async () => ok([])));
    expect(await db.prepare("SELECT 1").first()).toBeNull();
  });

  it("throws when success is false, with the API's reason", async () => {
    const db = httpD1(options(async () =>
      Response.json({ success: false, errors: [{ code: 7500, message: "no such table: t" }], result: [] })));
    await expect(db.prepare("SELECT * FROM t").all()).rejects.toThrow("D1 API failed: no such table: t");
  });

  it("throws on a non-ok status, and the token is in no message", async () => {
    const db = httpD1(options(async () =>
      Response.json({ success: false, errors: [{ code: 10000, message: "Authentication error" }] }, { status: 403 })));
    const error = await db.prepare("SELECT 1").run().catch((e: Error) => e);
    expect((error as Error).message).toBe("D1 API HTTP 403: Authentication error");
    expect((error as Error).message).not.toContain(TOKEN);
  });

  it("throws on a non-JSON error page", async () => {
    const db = httpD1(options(async () => new Response("<html>bad gateway</html>", { status: 502 })));
    await expect(db.prepare("SELECT 1").run()).rejects.toThrow("D1 API HTTP 502");
  });
});
