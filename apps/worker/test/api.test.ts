import { describe, expect, it, vi } from "vitest";
import { setup } from "./setup-api.ts";

vi.spyOn(console, "error").mockImplementation(() => {});

const q = (text: string) => `/api/streets?q=${encodeURIComponent(text)}`;

describe("GET /api/streets", () => {
  it.each([
    ["Город", [1]],
    ["вул. ГОРОДОЦЬКА", [1]],
    ["мар’яна круш", [3]],
    ["круш город", []],
    ["доцька", []],
    ["%", []],
    ["го%", [1]], // punctuation is not a word character, so it never reaches SQL
    ["__", []],
    ["крушельницькогокрушельницького", []],
    ["", []],
  ])("searches %s", async (text, ids) => {
    const { status, body } = await setup().call(q(text));
    expect(status).toBe(200);
    expect(body.map((s: { id: number }) => s.id)).toEqual(ids);
  });

  it("returns at most 20", async () => {
    const { sqlite, call } = setup();
    for (let id = 10; id < 40; id++) {
      sqlite.exec(`INSERT INTO streets VALUES (${id}, 'Нова ${id}', 'вулиця', 'нова')`);
    }
    expect((await call(q("нова"))).body).toHaveLength(20);
  });

  it("needs q", async () => {
    expect((await setup().call("/api/streets")).status).toBe(400);
  });
});

describe("GET /api/places", () => {
  it("returns places inside the box", async () => {
    const { body } = await setup().call("/api/places?bbox=24.0,49.8,24.05,49.85");
    expect(body).toEqual([{
      id: "osm:node/1", name: "A", category: "cafe", lat: 49.84, lon: 24.03,
      openingHours: null, source: "osm",
    }]);
  });

  it("caps the results", async () => {
    const { sqlite, call } = setup();
    for (let i = 0; i < 510; i++) {
      sqlite.exec(`INSERT INTO places VALUES ('p${i}', 'P', 'cafe', 49.84, 24.03, NULL, 'osm')`);
    }
    expect((await call("/api/places?bbox=23,49,25,51")).body).toHaveLength(500);
  });

  it.each(["", "?bbox=1,2,3", "?bbox=a,49,25,50", "?bbox=,49,25,50", "?bbox=25,49,24,50",
    "?bbox=24,49,25,95", "?bbox=24,49,Infinity,50"])("rejects '%s'", async (query) => {
    expect((await setup().call(`/api/places${query}`)).status).toBe(400);
  });
});

describe("routing", () => {
  it("allows only GET", async () => {
    expect((await setup().call(q("го"), { method: "POST" })).status).toBe(405);
  });

  it("answers 404 elsewhere", async () => {
    expect((await setup().call("/api/nope")).status).toBe(404);
  });

  it("answers 500 as JSON when the database fails", async () => {
    const { sqlite, call } = setup();
    sqlite.exec("DROP TABLE places");
    expect(await call("/api/places?bbox=23,49,25,51")).toEqual({
      status: 500, body: { error: "internal error" },
    });
  });
});
