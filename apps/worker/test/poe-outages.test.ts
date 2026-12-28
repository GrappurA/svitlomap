// Полтава's outages by house: read by the fetcher, sent in, matched to our houses and served.
// The rows are real answers of poe.pl.ua (23-28.12.2026).
import type { OutagesAnswer } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runOnce } from "../../../scripts/outages/run-once.ts";
import { handleRequest } from "../src/http/router.ts";
import { readPoeRows } from "../src/poe/client.ts";
import { poeFinders } from "../src/poe/job.ts";
import { parsePoeList } from "../src/poe/parse.ts";
import { RefusedError } from "../src/voe/client.ts";
import { fakeD1 } from "./fake-d1.ts";

const NOW = new Date("2026-12-27T07:35:00Z"); // Kyiv 09:35
const row = (from: string, until: string, addresses: string, kind: string) =>
  ({ fil_code: 23, out_text: `<tr><td>${from}</td><td>${until}</td><td>${addresses}</td><td>${kind}</td><tr>` });
const EMERGENCY = row("26.12.2026 21:04:42", "27.12.2026 12:04",
  "<b>м.Полтава</b><br><b>вул.Докучаєва</b> (б. 1/7, 3)<br><br><b>м.Полтава</b><br><b>вул.Докучаєва</b> (б. 1/7, 3, 3G)<br>",
  "Аварійна перерва");
const PLANNED = row("27.12.2026 09:15:00", "27.12.2026 17:00",
  "<b>с.Розсошенці</b><br><b>вул.Полтавська</b> (б. 1, 3)<br><br><b>с.Розсошенці</b><br>Розсошенці, вул.Полтавська, 1, пр.272,<br><b>вул.Полтавська</b> (б. 1, 3)<br>",
  "Планова перерва");
const GAV = row("23.12.2026 08:47:00", "23.12.2026 10:47",
  "<b>м.Полтава</b><br>Полтава, вул. Автобазівська, 2/9,<br>Полтава, вул. Автобазівська, 7,<br>Полтава, вул. Автобазівська, 8/2<br>",
  "Застосування графіків обмеження споживачів (ГАВ)");
const KREMENCHUK = row("27.12.2026 11:10:00", "28.12.2026 09:10",
  "<b>м.Кременчук</b><br><b>вул.Переяславська</b> (б. 39/2, 51Б),<br><b>пров.Турбiнний</b> (б. 4, 4А)<br><br><b>м.Кременчук</b><br>Кременчук, вул. Переяславська, 42-А,<br><b>прос.Свободи (60-р Жовтня)</b> (б. 8),<br>Кременчук, вул. Сержанта Мельничука, 9-А<br>",
  "Аварійна перерва");
const list = (...rows: unknown[]) => JSON.stringify(rows);

describe("POE's list", () => {
  it("reads times, kinds and houses, and joins a street printed twice", () => {
    expect(parsePoeList(list(EMERGENCY, PLANNED, GAV))).toEqual([
      { id: "0", kind: "emergency", from: "2026-12-26 21:04", until: "2026-12-27 12:04", confirmed: true,
        streets: [{ settlement: "Полтава", street: "вул.Докучаєва", houses: ["1/7", "3"] }] },
      { id: "1", kind: "planned", from: "2026-12-27 09:15", until: "2026-12-27 17:00", confirmed: true,
        streets: [{ settlement: "Розсошенці", street: "вул.Полтавська", houses: ["1", "3"] }] },
      { id: "2", kind: "limits", from: "2026-12-23 08:47", until: "2026-12-23 10:47", confirmed: true,
        streets: [{ settlement: "Полтава", street: "вул. Автобазівська", houses: ["2/9", "7", "8/2"] }] },
    ]);
  });

  it("reads single addresses among the streets", () => {
    expect(parsePoeList(list(KREMENCHUK))[0]!.streets.map(({ street, houses }) => [street, houses])).toEqual([
      ["вул.Переяславська", ["39/2", "51Б", "42А"]], ["пров.Турбiнний", ["4", "4А"]],
      ["прос.Свободи (60-р Жовтня)", ["8"]], ["вул. Сержанта Мельничука", ["9А"]],
    ]);
  });

  it("an empty list is empty; a page, an error or a changed row is a failure", () => {
    expect(parsePoeList("[]")).toEqual([]);
    for (const text of ["", "<html>Just a moment...</html>", '{"error":1}', '[{"fil_code":23}]',
      list(row("today", "", "", "Аварійна перерва"))]) {
      expect(() => parsePoeList(text)).toThrow();
    }
  });

  it("leaves out the hourly schedule and kinds it does not know", () => {
    expect(parsePoeList(list({ ...EMERGENCY, out_text: EMERGENCY.out_text.replace("Аварійна перерва", "Графік погодинних обмежень (ГПВ)") },
      { ...EMERGENCY, out_text: EMERGENCY.out_text.replace("Аварійна перерва", "Інше") }))).toEqual([]);
  });

  it("asks for the city's branch and today; a refusal is told apart", async () => {
    let sent = "";
    await readPoeRows((async (_: string, init: RequestInit) => {
      sent = String(init.body);
      return new Response("[]");
    }) as any, "2026-12-28");
    expect(JSON.parse(new URLSearchParams(sent).get("disconngav")!)).toEqual({ filialid: "23", date_in: "28-12-2026" });
    const answer = (status: number) => (async () => new Response("no", { status })) as any;
    await expect(readPoeRows(answer(403), "2026-12-28")).rejects.toBeInstanceOf(RefusedError);
    await expect(readPoeRows(answer(503), "2026-12-28")).rejects.not.toBeInstanceOf(RefusedError);
  });
});

describe("POE's street names", () => {
  const find = poeFinders([
    [1, "Докучаєва", "вулиця"], [2, "Щепотьєва бульв.", "бульвар"], [3, "Соборний майдан", "вулиця"],
    [4, "Євгена Гребінки", "вулиця"], [5, "Миколи Ярошенка", "вулиця"], [6, "Полтавська (Розсошенці)", "вулиця"],
    [7, "Докучаєва пров.", "провулок"], [8, "Лісова (Тахтаулово)", "вулиця"],
  ].map(([id, name, type]) => ({ id: id as number, name: name as string, type: type as string })));
  const city = find.get("Полтава")!;

  it.each([["вул.Докучаєва", 1], ["бул. Щепотьєва", 2], ["майдан Соборний", 3], ["вул. Ярошенка", 5],
    ["пров.Докучаєва", 7], ["вул. Докучаєва (Стара)", 1]])("%s", (name, id) => expect(city(name)).toBe(id));

  it("leaves out what is not certain, and keeps villages apart", () => {
    for (const name of ["вул. Щепотьєва", "вул. Гребінки", "вул. Полтавська", "просп.Докучаєва"]) expect(city(name)).toBeNull();
    expect(find.get("Розсошенці")!("вул.Полтавська")).toBe(6);
  });
});

describe("Полтава's lists sent in", () => {
  afterEach(() => vi.restoreAllMocks());

  function setup() {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    sqlite.exec(`INSERT INTO streets (id, name, type, search, city) VALUES
      (1, 'Докучаєва', 'вулиця', '', 'poltava'), (2, 'Полтавська (Розсошенці)', 'вулиця', '', 'poltava'),
      (3, 'Полтавська', 'вулиця', '', 'poltava')`);
    sqlite.exec(`INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon, city) VALUES
      (1, '3', '3', '1.1', 49.59, 34.55, 'poltava'), (2, '1', '1', '1.1', 49.57, 34.49, 'poltava'),
      (3, '1', '1', '1.1', 49.6, 34.6, 'poltava')`);
    const env = { DB: db, OUTAGES_KEY: "right" } as any;
    const post = (query: string, body: unknown, key = "right") => handleRequest(new Request(`https://s.test/api/outages${query}`, {
      method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify(body),
    }), env, NOW);
    const run = (answer: string, now = NOW) => runOnce({
      city: "poltava", app: "https://s.test", key: "right", now,
      fetcher: (async (url: string, init: RequestInit) => url.startsWith("https://s.test")
        ? handleRequest(new Request(url, init), env, now) : new Response(answer)) as any,
    });
    const get = async (city = "poltava") =>
      (await (await handleRequest(new Request(`https://s.test/api/outages?city=${city}`), env, NOW)).json()) as OutagesAnswer;
    return { run, get, post };
  }

  it("stores the houses we know, the village apart from the city, and drops the old row", async () => {
    const t = setup();
    await t.run(list(EMERGENCY, PLANNED, GAV));
    const { fetchedAt, notices } = await t.get();
    expect(fetchedAt).toBe(NOW.toISOString());
    expect(notices.map((one) => [one.kind, one.points])).toEqual([
      ["emergency", [[49.59, 34.55]]], ["planned", [[49.57, 34.49]]]]);
    expect(await t.get("vinnytsia")).toEqual({ fetchedAt: null, notices: [] });
  });

  it("a changed answer keeps the old copy; an empty one clears it", async () => {
    const t = setup();
    await t.run(list(EMERGENCY));
    await expect(t.run("<html></html>", new Date(NOW.getTime() + 600_000))).rejects.toThrow();
    expect(await t.get()).toMatchObject({ fetchedAt: NOW.toISOString(), notices: [{}] });
    await t.run("[]");
    expect((await t.get()).notices).toEqual([]);
  });

  it("only with the key, for a city that is sent in, and never a damaged list", async () => {
    const t = setup();
    const good = { id: "0", kind: "emergency", from: "2026-12-26 21:04", until: null, confirmed: true,
      streets: [{ settlement: "Полтава", street: "вул.Докучаєва", houses: ["3"] }] };
    expect((await t.post("?city=poltava", { streetRows: [good] }, "wrong")).status).toBe(401);
    expect((await t.post("?city=lviv", { rows: [] })).status).toBe(400);
    // An empty list of ours must never be taken for Вінниця's, also by a Worker from before.
    expect((await t.post("", { streetRows: [] })).status).toBe(400);
    expect((await t.post("?city=poltava", { rows: [] })).status).toBe(400);
    for (const streets of [undefined, [{}], [{ ...good.streets[0], houses: [3] }], [{ ...good.streets[0], street: "" }]]) {
      expect((await t.post("?city=poltava", { streetRows: [{ ...good, streets }] })).status).toBe(400);
    }
    expect((await t.post("?city=poltava", { streetRows: [good] })).status).toBe(200);
  });
});
