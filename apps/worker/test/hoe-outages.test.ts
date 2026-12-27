// Хмельницький's outage lists: read in the city's run, matched to our houses, served beside Вінниця's.
// The fixtures are real answers of hoe.com.ua for other districts (2026-12-26), cut to two rows.
import type { OutagesAnswer } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { watchCity } from "../src/city-watch.ts";
import { dateRange } from "../src/hoe/client.ts";
import { hoeFinders } from "../src/hoe/job.ts";
import { hoeStreet } from "../src/hoe/names.ts";
import { parseHoeList } from "../src/hoe/parse.ts";
import { handleRequest } from "../src/http/router.ts";
import { fakeD1 } from "./fake-d1.ts";
import emergencyPage from "./fixtures/hoe-emergency.html?raw";
import emptyPage from "./fixtures/hoe-empty.html?raw";
import plannedPage from "./fixtures/hoe-planned.html?raw";
import promptPage from "./fixtures/hoe-prompt.html?raw";

const NOW = new Date("2026-12-26T18:25:00Z"); // Kyiv 20:25
const HEADING = '<h3 class="heading events-heading">Аварійні відключення - Хмельницький РЕМ</h3>';
const asCity = (page: string) => page.replace(/[^>]+ РЕМ</, "Хмельницький РЕМ<");

const row = (settlement: string, streets: [string, string][], from = "26.12.2026 <strong>19:00</strong>") => `
<tr><td><p class="city">${settlement}</p></td><td>
  Аварійні
</td><td><div class="stime">26.12.2026</div></td><td><div class="stime">${from}</div></td>
<td><div class="stime">26.12.2026 <strong>23:30</strong></div></td></tr>
<tr class="street"><td>${streets.map(([street, houses]) =>
  `<p><strong>${street}</strong><span class="house"> ${houses} </span></p>`).join("")}</td></tr>`;
const page = (...rows: string[]) => `${HEADING}<table><tbody>${rows.join("")}</tbody></table>`;
const CITY = "м. Хмельницький (Хмельницька громада)";

describe("HOE's answers", () => {
  it("reads planned works and network limits of other districts", () => {
    const planned = parseHoeList(asCity(plannedPage), "p");
    expect(planned).toHaveLength(2);
    expect(planned[0]).toMatchObject({ kind: "planned", from: "2026-12-27 09:00", until: "2026-12-27 17:00", streets: [] });
    expect(parseHoeList(asCity(emergencyPage), "e").map((one) => one.kind)).toEqual(["limits", "emergency"]);
  });

  it("«nothing found» is an empty list; a prompt or another РЕМ is a failure", () => {
    expect(parseHoeList(emptyPage, "e")).toEqual([]);
    expect(() => parseHoeList(promptPage, "e")).toThrow();
    expect(() => parseHoeList(plannedPage, "p")).toThrow();
    expect(() => parseHoeList(HEADING, "e")).toThrow();
  });

  it("keeps certain house numbers only, of the city and its громада's villages", () => {
    const [mine, village, namesake] = parseHoeList(page(
      row(CITY, [["вул. Подільська", "24-А, 25 а, 1/3-А, 7, 1-3, б/н, оп.27, 2в-2"]]),
      row("с. Олешин (Хмельницька громада)", [["вул. Лугова", "1"]]),
      row("с. Олешин (Городоцька громада)", [["вул. Лугова", "1"]]),
    ), "e");
    expect(mine!.streets[0]!.houses).toEqual(["24А", "25А", "1/3А", "7"]);
    expect(village!.streets[0]!.settlement).toBe("Олешин");
    expect(namesake!.streets).toEqual([]);
  });

  it("asks for real dates", () => expect(dateRange("2027-01-01")).toBe("30.12.2026 - 04.01.2027"));
});

describe("HOE's street names", () => {
  const find = hoeFinders([
    [1, "Подільська", "вулиця"], [2, "Степана Бандери", "вулиця"], [3, "Миру", "проспект"],
    [4, "Корольова", "вулиця"], [5, "Кришталевий проїзд 3-й", "проїзд"], [6, "Лугова 1-ша", "вулиця"],
    [7, "Подільська (Олешин)", "вулиця"], [8, "Львівське шосе", "шосе"],
  ].map(([id, name, type]) => ({ id: id as number, name: name as string, type: type as string })));
  const city = find.get("Хмельницький")!;

  it.each([
    ["вул. Подільська", 1], ["вул. Бандери С.", 2], ["пр.Миру", 3], ["вул. Корольова академіка", 4],
    ["проїзд3-й Кришталевий", 5], ["вул. 1- а Лугова", 6], ["вул. Львівське шоссе", 8],
  ])("%s", (name, id) => expect(city(name)).toBe(id));

  it("leaves out what is not certain, and keeps a village's streets apart", () => {
    expect(city("вул. Польова")).toBeNull();
    expect(city("пров. Подільська")).toBeNull();
    expect(find.get("Олешин")!("вул. Подільська")).toBe(7);
    expect(hoeStreet("вул. Миру")).toBe("вулиця Миру");
  });
});

describe("Хмельницький's outages by address", () => {
  afterEach(() => vi.restoreAllMocks());

  function setup() {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    sqlite.exec(`INSERT INTO streets (id, name, type, search, city)
      VALUES (1, 'Подільська', 'вулиця', 'подільська', 'khmelnytskyi')`);
    sqlite.exec(`INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon, city)
      VALUES (1, '7', '7', '1.1', 49.42, 26.98, 'khmelnytskyi')`);
    const sent: string[] = [];
    const run = (now: Date, emergency: string, planned = emptyPage) => watchCity("khmelnytskyi", db, async (_, init) => {
      sent.push(String(init!.body));
      return new Response(String(init!.body).startsWith("TypeId=1") ? emergency : planned);
    }, now);
    const get = async (now: Date) => {
      const request = new Request("http://x/api/outages?city=khmelnytskyi");
      return (await (await handleRequest(request, { DB: db }, now)).json()) as OutagesAnswer;
    };
    return { run, get, sent };
  }

  it("stores the houses we know, and reads the same page once", async () => {
    const t = setup();
    const list = page(row(CITY, [["вул. Подільська", "7, 9"], ["вул. Незнана", "1"]]));
    await t.run(NOW, list);
    expect(t.sent.map((body) => new URLSearchParams(body).get("DateRange")))
      .toEqual(["24.12.2026 - 29.12.2026", "24.12.2026 - 29.12.2026"]);
    const answer = await t.get(NOW);
    expect(answer.notices).toEqual([{ id: "e-0", kind: "emergency", from: "2026-12-26 19:00",
      until: "2026-12-26 23:30", confirmed: true, points: [[49.42, 26.98]] }]);
    const later = new Date(NOW.getTime() + 600_000);
    await t.run(later, list);
    expect(await t.get(later)).toEqual({ ...answer, fetchedAt: later.toISOString() });
  });

  it("keeps the old copy when a list cannot be read", async () => {
    const t = setup();
    await t.run(NOW, page(row(CITY, [["вул. Подільська", "7"]])));
    await t.run(new Date(NOW.getTime() + 600_000), emptyPage, promptPage);
    const answer = await t.get(NOW);
    expect(answer.fetchedAt).toBe(NOW.toISOString());
    expect(answer.notices).toHaveLength(1);
  });
});
