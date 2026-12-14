import { describe, expect, it } from "vitest";
import { setup } from "./setup-api.ts";

describe("GET /api/houses", () => {
  it("lists a street's house numbers once each", async () => {
    expect(await setup().call("/api/houses?street=1")).toMatchObject({ status: 200, body: ["39-Б"] });
  });

  it("is empty for an unknown street and refuses a bad id", async () => {
    const { call } = setup();
    expect((await call("/api/houses?street=99")).body).toEqual([]);
    expect((await call("/api/houses?street=x")).status).toBe(400);
  });
});
