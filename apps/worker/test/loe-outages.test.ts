// Львів's outages by house: read in the city's run, matched to our houses, served like the others.
// The fixture is a real answer of LOE's (2026-12-27 09:00): 22 rows, most of them twice.
import type { OutagesAnswer } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { watchCity } from "../src/city-watch.ts";
import { handleRequest } from "../src/http/router.ts";
import { loeFinders } from "../src/loe/names.ts";
import { parseLoeRows, readPage } from "../src/loe/parse.ts";
import { fakeD1 } from "./fake-d1.ts";
import realPage from "./fixtures/loe-outages.json?raw";

const NOW = new Date("2026-12-27T07:00:00Z"); // Kyiv 09:00
const item = (over: object = {}) => ({
  street: { name: "Потебні О." }, buildingNames: "11, 11-А", typeOff: 1, switchSubReason: 0,
  dateEvent: "2026-12-27T07:30:52+02:00", datePlanIn: "2026-12-27T10:30:23+02:00", ...over,
});
const page = (items: object[], total = items.length) =>
  JSON.stringify({ "hydra:totalItems": total, "hydra:member": items });

describe("LOE's list by house", () => {
  it("joins the repeated rows of a real answer", () => {
    const { total, items } = readPage(realPage);
    expect([total, items.length]).toEqual([22, 22]);
    const rows = parseLoeRows(items, "Львів");
    expect(rows.map((row) => [row.kind, row.from, row.until, row.streets.length])).toEqual([
      ["emergency", "2026-12-27 07:30", "2026-12-27 10:30", 8],
      ["emergency", "2026-12-27 07:31", "2026-12-27 09:30", 1],
      ["emergency", "2026-12-27 08:46", "2026-12-27 09:30", 2],
    ]);
    expect(rows[0]!.streets.find((one) => one.street === "Потебні О.")!.houses)
      .toEqual(["11", "11А", "13", "15", "2", "3", "4", "5", "6", "7", "8", "9"]);
    expect(parseLoeRows([...items].reverse(), "Львів")).toEqual(rows);
  });

  it.each([
    [0, 0, "planned"], [1, 0, "emergency"], [2, 0, "switching"], [1, 1, "limits"], [1, 3, "limits"],
    [30, 0, undefined], [1, 2, undefined], [7, 0, undefined], [1, 9, undefined],
  ])("type %i, schedule %i: %s", (typeOff, switchSubReason, kind) =>
    expect(parseLoeRows([item({ typeOff, switchSubReason })], "Львів")[0]?.kind).toBe(kind));

  it("leaves out unclear house numbers, and allows no promised time", () => {
    const [row] = parseLoeRows([item({ buildingNames: "5, 7-9, б/н, 20/1, ", datePlanIn: null })], "Львів");
    expect(row).toMatchObject({ until: null, streets: [{ houses: ["20/1", "5"] }] });
  });

  it("another shape is a failure, not an empty list", () => {
    expect(() => readPage("{}")).toThrow();
    expect(() => readPage("<html>")).toThrow();
    expect(() => parseLoeRows([item({ dateEvent: "soon" })], "Львів")).toThrow();
    expect(() => parseLoeRows([item({ street: null })], "Львів")).toThrow();
  });
});

describe("LOE's street names", () => {
  const find = loeFinders([
    [1, "Коцюбинського М.", "вулиця"], [2, "Заозерний пров. 1-й", "провулок"], [3, "Лісова", "вулиця"],
    [4, "Лісова (Оброшине)", "вулиця"], [5, "Сушко-Скачківської (Біл.)", "вулиця"], [6, "Двійник", "вулиця"],
    [7, "Двійник", "вулиця"],
  ].map(([id, name, type]) => ({ id: id as number, name: name as string, type: type as string })), ["Оброшине"]);

  it.each([
    ["Коцюбинського М.", 1], ["Заозерний пров. 1-й", 2], ["Лісова", 3], ["Сушко-Скачківської (Біл.)", 5],
    ["Коцюбинського Ю.", null], ["Коцюбинського", null], ["Заозерний пров. 2-й", null], ["Двійник", null],
  ])("%s: %s", (name, id) => expect(find.get("Львів")!(name)).toBe(id));
  it("a village's streets are its own", () => {
    expect(find.get("Оброшине")!("Лісова")).toBe(4);
    expect(find.get("Оброшине")!("Коцюбинського М.")).toBeNull();
  });
});

describe("Львів's outages by address", () => {
  afterEach(() => vi.restoreAllMocks());

  function setup() {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    sqlite.exec(`INSERT INTO streets (id, name, type, search, city) VALUES
      (1, 'Потебні О.', 'вулиця', 'потебні', 'lviv'), (2, 'Лісова (Оброшине)', 'вулиця', 'лісова', 'lviv')`);
    sqlite.exec(`INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon, city) VALUES
      (1, '11', '11', '1.1', 49.83, 23.97, 'lviv'), (1, '13', '13', '1.1', 49.84, 23.98, 'lviv'),
      (2, '1', '1', '4.2', 49.78, 23.87, 'lviv')`);
    const asked: string[] = [];
    // Telegram fails in every run here: it must not stop LOE's list.
    const run = (now: Date, city: string[], village = page([])) => watchCity("lviv", db, async (url) => {
      if (url.includes("t.me")) return new Response("", { status: 500 });
      asked.push(url);
      const number = Number(new URL(url).searchParams.get("page"));
      return new Response(url.includes("city.id=693") ? city[number - 1] ?? "" : village);
    }, now);
    const get = async (now: Date) => {
      const request = new Request("http://x/api/outages?city=lviv");
      return (await (await handleRequest(request, { DB: db }, now)).json()) as OutagesAnswer;
    };
    return { run, get, asked };
  }
  const later = new Date(NOW.getTime() + 600_000);

  it("reads every page, the city and the village", async () => {
    const t = setup();
    await t.run(NOW, [page([item()], 2), page([item({ buildingNames: "13" })], 2)],
      page([item({ street: { name: "Лісова" }, buildingNames: "1", typeOff: 0 })]));
    expect(t.asked).toHaveLength(3);
    const { notices } = await t.get(NOW);
    expect(notices.map((one) => [one.kind, one.points])).toEqual([
      ["emergency", [[49.83, 23.97], [49.84, 23.98]]], ["planned", [[49.78, 23.87]]],
    ]);
  });

  it("an empty list takes the outages away; one that cannot be read does not", async () => {
    const t = setup();
    await t.run(NOW, [page([item()])]);
    await t.run(later, [page([item()], 40), page([], 40)]);
    await t.run(later, [page([item()])], "<html>");
    expect(await t.get(NOW)).toMatchObject({ fetchedAt: NOW.toISOString(), notices: [{ kind: "emergency" }] });
    await t.run(later, [page([])]);
    expect(await t.get(later)).toEqual({ fetchedAt: later.toISOString(), notices: [] });
  });
});
