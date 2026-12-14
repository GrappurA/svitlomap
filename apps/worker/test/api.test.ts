import { describe, expect, it, vi } from "vitest";
import { setup } from "./setup-api.ts";

vi.spyOn(console, "error").mockImplementation(() => {});

describe("routing", () => {
  it("allows only GET", async () => {
    expect((await setup().call("/api/houses?street=1", { method: "POST" })).status).toBe(405);
  });

  it("answers 404 elsewhere", async () => {
    expect((await setup().call("/api/nope")).status).toBe(404);
  });

  it("no longer serves street search or places by box: the app reads static files", async () => {
    expect((await setup().call("/api/streets?q=го")).status).toBe(404);
    expect((await setup().call("/api/places?bbox=23,49,25,51")).status).toBe(405);
  });

  it("answers 500 as JSON when the database fails", async () => {
    const { sqlite, call } = setup();
    sqlite.exec("DROP TABLE houses");
    expect(await call("/api/houses?street=1")).toEqual({
      status: 500, body: { error: "internal error" },
    });
  });
});
