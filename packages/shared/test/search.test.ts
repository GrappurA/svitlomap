import { describe, expect, it } from "vitest";
import { matchStreets, searchWords } from "../src/search.ts";
import type { StreetType } from "../src/types.ts";

const street = (name: string, type: StreetType, search: string) => ({ name, type, search });

// In file order, as streets.json keeps them.
const STREETS = [
  street("20 Березня", "вулиця", "20 березня"),
  street("Алеї пров. 1-й (Стрижавка)", "провулок", "1-й алеї стрижавка"),
  street("Київська", "вулиця", "київська"),
  street("Марко Вовчок бульв.", "бульвар", "вовчок марко"),
  street("Марка-Вовчок", "вулиця", "марка-вовчок"),
  street("Ринок пл.", "площа", "ринок"),
  street("Свободи бульв.", "бульвар", "свободи"),
  street("Свободи", "провулок", "свободи"),
  street("Соборна", "вулиця", "соборна"),
  street("Шевченка Т.", "вулиця", "тараса шевченка"),
  street("Шолом-Алейхема", "проспект", "шолом-алейхема"),
];

const found = (query: string) => matchStreets(STREETS, query).map((item) => item.name);

describe("matchStreets", () => {
  it.each([
    ["бульвар", ["Марко Вовчок бульв.", "Свободи бульв."]],
    ["б-р", ["Марко Вовчок бульв.", "Свободи бульв."]],
    ["площа", ["Ринок пл."]],
    ["провулок", ["Алеї пров. 1-й (Стрижавка)", "Свободи"]],
    ["пр-т", ["Шолом-Алейхема"]],
  ])("finds streets by the type alone: %s", (query, names) => {
    expect(found(query)).toEqual(names);
  });

  it.each(["бул", "бульв", "бульв."])("finds by a half typed or short type: %s", (query) => {
    expect(found(query)).toEqual(["Марко Вовчок бульв.", "Свободи бульв."]);
  });

  it("finds by a start of the type that several types share", () => {
    expect(found("пр")).toEqual(["Алеї пров. 1-й (Стрижавка)", "Свободи", "Шолом-Алейхема"]);
    expect(found("вули")).toContain("Соборна");
  });

  it.each(["Свободи бульв.", "бульв. св", "бульвар свободи", "свободи бул", "БУЛЬВАР СВОБ"])(
    "puts first the name as shown or with its type: %s", (query) => {
      // The lane follows: a wrong type does not hide a street.
      expect(found(query)).toEqual(["Свободи бульв.", "Свободи"]);
    });

  it("finds by one first letter", () => {
    expect(found("С")).toEqual([
      "Алеї пров. 1-й (Стрижавка)", "Свободи бульв.", "Свободи", "Соборна",
    ]);
  });

  it("searches for the last of several single letters", () => {
    expect(searchWords("т. ш")).toEqual(["ш"]);
    expect(found("т ш")).toEqual(found("ш"));
  });

  it.each([["Вовчок", "Марка-Вовчок"], ["Алейхема", "Шолом-Алейхема"]])(
    "finds the second part of a double name: %s", (query, name) => {
      expect(found(query)).toContain(name);
    });

  it("leaves out initials", () => {
    expect(found("Т. Шевченка")).toEqual(["Шевченка Т."]);
    expect(found("Т.Шевченка")).toEqual(["Шевченка Т."]);
  });

  it("orders by name, then with the type, then with the type ignored", () => {
    // «пл» starts no name here, so the type decides.
    expect(found("пл")).toEqual(["Ринок пл."]);
    // «вулиця» is not the boulevard's or the lane's type: they still come, after the streets.
    expect(found("вулиця Свободи")).toEqual(["Свободи бульв.", "Свободи"]);
    expect(found("провулок свободи")).toEqual(["Свободи", "Свободи бульв."]);
    const two = [street("Ринок", "алея", "ринок"), street("Алеї", "вулиця", "алеї")];
    expect(matchStreets(two, "але").map((item) => item.name)).toEqual(["Алеї", "Ринок"]);
  });

  it("keeps what was found before: words of the name, digits, a full type", () => {
    expect(found("свобо")).toEqual(["Свободи бульв.", "Свободи"]);
    expect(found("20 бер")).toEqual(["20 Березня"]);
    expect(found("пров. 1")).toContain("Алеї пров. 1-й (Стрижавка)");
    // The lone digit of a name is not in its search text.
    expect(matchStreets([street("Зіркова 1 (Гаї)", "вулиця", "гаї зіркова")], "Зіркова 1 (Гаї)"))
      .toHaveLength(1);
    expect(found("1")).toEqual(["Алеї пров. 1-й (Стрижавка)"]);
    expect(found("шолом-ал")).toEqual(["Шолом-Алейхема"]);
    expect(found("пл. Ринок")).toEqual(["Ринок пл."]);
  });

  it("keeps a name that starts like a type, after another type", () => {
    const lane = [street("Прорізна пров.", "провулок", "прорізна")];
    expect(matchStreets(lane, "вулиця про")).toEqual(lane);
  });

  it("matches only the start of a word", () => {
    expect(found("вул. Собор")).toEqual(["Соборна"]);
    expect(found("борна")).toEqual([]);
  });

  it("finds nothing for an empty, punctuation only or unknown query", () => {
    for (const query of ["", "  ", ".", "«", "Жовтнева", "бульвар жовт"]) {
      expect(found(query)).toEqual([]);
    }
  });

  it("returns at most 20", () => {
    const many = Array.from({ length: 30 }, (_, i) => street(`Нова ${i}`, "вулиця", "нова"));
    expect(matchStreets(many, "вул")).toHaveLength(20);
  });
});
