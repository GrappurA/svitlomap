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

describe("GET /api/houses for another city", () => {
  it("answers Lviv's list for `lviv` or no city, and an empty one for any other", async () => {
    const { call } = setup();
    expect((await call("/api/houses?street=1&city=lviv")).body).toEqual(["39-Б"]);
    expect((await call("/api/houses?street=1&city=test")).body).toEqual([]);
  });
});
