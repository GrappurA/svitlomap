// Вінниця's outages by address: VOE's tables read, matched to our houses, stored and served.
import type { OutagesAnswer } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleRequest } from "../src/http/router.ts";
import { readAddresses } from "../src/voe/addresses.ts";
import { listPaths, readVoeRows, RefusedError } from "../src/voe/client.ts";
import { lastPage, parseVoePage } from "../src/voe/parse.ts";
import { streetFinder } from "../src/voe/street-match.ts";
import { fakeD1 } from "./fake-d1.ts";
import { runOnce } from "../../../scripts/outages/run-once.ts";

const NOW = new Date("2026-12-26T18:25:00Z"); // Kyiv 20:25
const HEAD = ["п/п", "Тип відключення", "Плановий час закінчення", "Назва населеного пункту",
  "Назва вулиць, перелік будинків", "Початок відключення", "Фактичний час закінчення",
  "Час формування інформації", "ID"];
const PLANNED_HEAD = [...HEAD.slice(0, 5), "Статус", ...HEAD.slice(5)];
const table = (head: string[], rows: string[][]) => `<main><table class="x"><thead><tr>${
  head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${
  rows.map((r) => `<tr>${r.map((c) => `<td> ${c} </td>`).join("")}</tr>`).join("\n")}</tbody></table></main>`;
const NONE = table(HEAD, [["За вибраний період інформації немає."]]);
const emergency = (id: string, addresses: string, from: string, until = "", ended = "", type = "Аварійне відключення") =>
  ["1", type, until, "ВІННИЦЯ", addresses, from, ended, "2026-12-26 20:21:02", id];

const STREETS = [
  [1, "Марії Литвиненко-Вольгемут", "вулиця"], [2, "Марії Литвиненко-Вольгемут пров. 1-й", "провулок"],
  [3, "Василя Порика", "вулиця"], [4, "Хмельницьке шосе", "шосе"], [5, "Дмитра Михайловського", "вулиця"],
  [6, "Б. Хмельницького (Стрижавка)", "вулиця"], [7, "Богдана Хмельницького", "вулиця"],
  [8, "І. Богуна", "вулиця"], [9, "Юхима Сіцінського", "вулиця"], [10, "Нова Садова", "вулиця"],
] as const;
const finder = streetFinder(STREETS.filter(([id]) => id !== 6).map(([id, name, type]) => ({ id, name, type })));

describe("VOE's street names", () => {
  it.each([
    ["вулиця Маріі Литвиненко-Вольгемут", 1], // «і» for «ї»
    ["провулок 1-й Маріі Литвиненко-Вольгемут", 2],
    ["* 1-й Маріі Литвиненко-Вольгемут", 2],
    ["вулиця В.Порика", 3],
    ["вулиця Хмельницьке шосе", 4],
    ["вулиця Михайловського", 5], // checked by hand
    ["вулиця І. Богуна", 8],
  ])("%s", (name, id) => expect(finder(name)).toBe(id));

  it.each([
    "* Маріі Литвиненко-Вольгемут", // a lane we do not have, not the street
    "провулок В.Порика", "вулиця О.Порика", "вулиця Садова", "вулиця Ю. Сіцінського", "вулиця",
  ])("leaves out «%s»", (name) => expect(finder(name)).toBeNull());

  it("leaves out a letter that fits two streets", () => {
    const find = streetFinder([{ id: 1, name: "Івана Франка", type: "вулиця" }, { id: 2, name: "Ірини Франка", type: "вулиця" }]);
    expect(find("вулиця І.Франка")).toBeNull();
  });
});

describe("VOE's address text", () => {
  it("splits settlements, streets and houses", () => {
    expect(readAddresses("АГРОНОМІЧНЕ: вул. Х 1,2,ВІННИЦЯ: вулиця У 3,5А,5А; вулиця 600-Річчя 17; ; вул. Z Б/Н")).toEqual([
      { settlement: "АГРОНОМІЧНЕ", street: "вул. Х", houses: ["1", "2"] },
      { settlement: "ВІННИЦЯ", street: "вулиця У", houses: ["3", "5А"] },
      { settlement: "ВІННИЦЯ", street: "вулиця 600-Річчя", houses: ["17"] },
    ]);
  });
});

describe("VOE's tables", () => {
  it("keeps open rows only and reads the kind, times and status", () => {
    const rows = parseVoePage(table(HEAD, [
      emergency("1", "ВІННИЦЯ: вулиця Х 1", "2026-12-26 18:55:41", "2026-12-27 16:55:41"),
      emergency("2", "ВІННИЦЯ: вулиця Х 2", "2026-12-26 10:00:00", "", "2026-12-26 12:00:00"),
      emergency("3", "ВІННИЦЯ: вулиця Х 3", "2026-12-26 10:00:00", "", "", "Заходи обмеження (ГАВ)"),
    ]));
    expect(rows).toMatchObject([
      { id: "1", kind: "emergency", from: "2026-12-26 18:55", until: "2026-12-27 16:55", confirmed: true },
      { id: "3", kind: "limits", until: null },
    ]);
    const planned = (status: string) => ["1", "Планове відключення", "2026-12-28 16:00:00", "ВІННИЦЯ", "ВІННИЦЯ: вулиця Х 1",
      status, "2026-12-28 10:00:00", "", "2026-11-24", "9"];
    expect(parseVoePage(table(PLANNED_HEAD, [planned("Підтверджено"), planned("Не підтверджено")])).map((r) => r.confirmed))
      .toEqual([true, false]);
  });

  it("an empty list is empty, an unknown page is an error", () => {
    expect(parseVoePage(NONE)).toEqual([]);
    expect(() => parseVoePage("<main>Just a moment...</main>")).toThrow();
    expect(() => parseVoePage(table(["a", "b"], [["1", "2"]]))).toThrow();
  });

  it("finds long tables' pages and the months at a month's edge", () => {
    expect(lastPage('<a href="?page=0">1</a><a href="?a=1&amp;page=1">2</a>')).toBe(1);
    expect(listPaths("2026-12-26")).toEqual([
      "emergency/2026/12/23", "planned/2026/12/23", "emergency/2026/12/25", "planned/2026/12/25"]);
    expect(listPaths("2027-01-01")).toContain("emergency/2026/12/23");
    expect(listPaths("2026-12-30")).toContain("planned/2027/01/23");
  });
});

describe("the outage lists sent in", () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(cityPage: string) {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    for (const street of STREETS) sqlite.prepare("INSERT INTO streets VALUES (?, ?, ?, '', 'vinnytsia')").run(...street);
    const house = sqlite.prepare("INSERT INTO houses VALUES (?, ?, ?, '1.1', ?, ?, 'vinnytsia')");
    house.run(1, "32", "32", 49.2, 28.4);
    house.run(1, "44", "44", 49.21, 28.41);
    house.run(7, "5", "5", 49.22, 28.42);
    house.run(6, "5", "5", 49.31, 28.48);
    const site = { page: cityPage, down: false };
    const fetcher = async (url: string) => site.down ? new Response("no", { status: 503 })
      : new Response(url.includes("emergency/2026/12/23") ? site.page : NONE);
    const env = { DB: db, OUTAGES_KEY: "right" } as any;
    const post = (body: unknown, key = "right", now = NOW) => handleRequest(new Request("https://s.test/api/outages", {
      method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify(body),
    }), env, now);
    // The fetcher's own code, its two addresses answered here.
    const run = (now: Date) => runOnce({
      city: "vinnytsia", app: "https://s.test", key: "right", now,
      fetcher: ((url: string, init: RequestInit) => url.startsWith("https://s.test")
        ? handleRequest(new Request(url, init), env, now) : fetcher(url)) as any,
    }).catch((cause: Error) => cause);
    const get = async (now: Date, city = "vinnytsia") => {
      const response = await handleRequest(new Request(`https://s.test/api/outages?city=${city}`), { DB: db } as any, now);
      return { status: response.status, body: (await response.json()) as OutagesAnswer };
    };
    return { run, get, site, post };
  }
  const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);
  const PAGE = table(HEAD, [
    emergency("1", "ВІННИЦЯ: вулиця Маріі Литвиненко-Вольгемут 32,44,99", "2026-12-26 18:55:41", "2026-12-26 21:00:00"),
    emergency("2", "СТРИЖАВКА: вулиця Б. Хмельницького 5", "2026-12-26 19:00:00", "2026-12-27 10:00:00"),
    emergency("3", "ВІННИЦЯ: проспект Космонавтів 66", "2026-12-15 06:06:54"),
  ]);

  it("stores the houses it can place, the village apart from the city", async () => {
    const t = setup(PAGE);
    expect((await t.get(NOW)).body).toEqual({ fetchedAt: null, notices: [] });
    await t.run(NOW);
    const { body } = await t.get(NOW);
    expect(body.fetchedAt).toBe(NOW.toISOString());
    expect(body.notices.map((n) => [n.id, n.points])).toEqual([
      ["1", [[49.2, 28.4], [49.21, 28.41]]], ["2", [[49.31, 28.48]]]]);
  });

  it("the same list only refreshes the time, a changed one is matched again", async () => {
    const t = setup(PAGE);
    await t.run(NOW);
    await t.run(later(10));
    expect((await t.get(later(10))).body).toMatchObject({ fetchedAt: later(10).toISOString(), notices: [{}, {}] });
    t.site.page = NONE;
    await t.run(later(20));
    expect((await t.get(later(20))).body.notices).toEqual([]);
  });

  it("a failed run or an unknown page keeps the old copy and its time", async () => {
    const t = setup(PAGE);
    await t.run(NOW);
    t.site.down = true;
    await t.run(later(10));
    t.site.down = false;
    t.site.page = "<main>Just a moment...</main>";
    await t.run(later(20));
    expect((await t.get(later(20))).body).toMatchObject({ fetchedAt: NOW.toISOString(), notices: [{}, {}] });
  });

  it("drops a notice three hours after the promised time; other cities have no list", async () => {
    const t = setup(PAGE);
    await t.run(NOW);
    expect((await t.get(later(214))).body.notices.map((n) => n.id)).toEqual(["1", "2"]);
    expect((await t.get(later(216))).body.notices.map((n) => n.id)).toEqual(["2"]);
    expect((await t.get(NOW, "ivano-frankivsk")).status).toBe(404);
  });

  it("only with the key, and never a damaged list", async () => {
    const t = setup(PAGE);
    await t.run(NOW);
    expect((await t.post({ rows: [] }, "wrong")).status).toBe(401);
    const row = { id: "1", kind: "emergency", from: "2026-12-26 18:55", until: null, confirmed: true, addresses: "" };
    for (const rows of [undefined, "x", [row, { ...row, from: "today" }], [{ ...row, kind: "other" }], Array(501).fill(row)]) {
      expect((await t.post({ rows })).status).toBe(400);
    }
    expect((await t.get(NOW)).body.notices).toHaveLength(2);
    expect((await t.post({ rows: [row] })).status).toBe(200);
  });

  it("without a key set, nobody may send", async () => {
    const request = new Request("https://s.test/api/outages", { method: "POST", headers: { authorization: "Bearer undefined" } });
    expect((await handleRequest(request, { DB: fakeD1().db } as any, NOW)).status).toBe(401);
  });

  it("a refusal by VOE is told apart from other failures", async () => {
    const answer = (status: number) => async () => new Response("no", { status });
    await expect(readVoeRows(answer(403) as any, "2026-12-26")).rejects.toBeInstanceOf(RefusedError);
    await expect(readVoeRows(answer(503) as any, "2026-12-26")).rejects.not.toBeInstanceOf(RefusedError);
  });
});
