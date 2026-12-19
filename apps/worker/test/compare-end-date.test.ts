// The comparison period end (scripts/vinnytsia-compare/end-date.ts) and --d1 settings.
import { describe, expect, it } from "vitest";
import { readD1Env, readDatabaseId } from "../../../scripts/vinnytsia-compare/d1-config.ts";
import { comparisonOver } from "../../../scripts/vinnytsia-compare/end-date.ts";

describe("comparisonOver", () => {
  it("is never over without COMPARE_UNTIL", () => {
    expect(comparisonOver(undefined, new Date("2030-01-01T00:00:00Z"))).toBe(false);
    expect(comparisonOver("", new Date("2030-01-01T00:00:00Z"))).toBe(false);
  });

  it("includes the whole last Kyiv day", () => {
    // 2026-12-26 23:59 Kyiv (UTC+2) is still the last day; 00:00 Kyiv on the 27th is over.
    expect(comparisonOver("2026-12-26", new Date("2026-12-26T21:59:00Z"))).toBe(false);
    expect(comparisonOver("2026-12-26", new Date("2026-12-26T22:00:00Z"))).toBe(true);
    expect(comparisonOver("2026-12-26", new Date("2026-12-19T10:20:00Z"))).toBe(false);
  });

  it("uses Kyiv summer time too", () => {
    // UTC+3 in July: 21:00Z on the 26th is already the 27th in Kyiv.
    expect(comparisonOver("2026-07-26", new Date("2026-07-26T20:59:00Z"))).toBe(false);
    expect(comparisonOver("2026-07-26", new Date("2026-07-26T21:00:00Z"))).toBe(true);
  });

  it("rejects a malformed date", () => {
    expect(() => comparisonOver("26.12.2026", new Date())).toThrow("YYYY-MM-DD");
  });
});

describe("--d1 settings", () => {
  it("reads database_id from wrangler.toml text", () => {
    expect(readDatabaseId('[[d1_databases]]\nbinding = "DB"\ndatabase_id = "abc-123"\n')).toBe("abc-123");
    expect(() => readDatabaseId("name = 'x'")).toThrow("database_id");
  });

  it("needs both Cloudflare variables and never names the values", () => {
    expect(readD1Env({ CLOUDFLARE_API_TOKEN: "t", CLOUDFLARE_ACCOUNT_ID: "a" })).toEqual({ token: "t", accountId: "a" });
    expect(() => readD1Env({ CLOUDFLARE_API_TOKEN: "t" })).toThrow("CLOUDFLARE_ACCOUNT_ID");
  });
});
