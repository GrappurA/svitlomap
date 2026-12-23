// How people type: a house number after the street, no apostrophes, other dashes and letters.
import { describe, expect, it } from "vitest";
import { matchStreets, splitHouse, typedHouse } from "../src/index.ts";
import type { StreetType } from "../src/types.ts";

const street = (name: string, type: StreetType, search: string) => ({ name, type, search });
const STREETS = [
  street("1 Травня (Загвіздя)", "вулиця", "загвіздя травня"),
  street("20 Березня", "вулиця", "20 березня"),
  street("5 лінія проїзд", "проїзд", "лінія"),
  street("Академіка Янгеля", "вулиця", "академіка янгеля"),
  street("Алеї", "вулиця", "алеї"),
  street("Генерала Деревʼянка", "вулиця", "генерала дерев'янка"),
  street("Городоцька", "вулиця", "городоцька"),
  street("Заозерний пров. 1-й", "провулок", "1-й заозерний"),
  street("Зіркова 1 (Гаї)", "вулиця", "гаї зіркова"),
  street("Мазепи І.", "вулиця", "івана мазепи"),
  street("Марка-Вовчок", "вулиця", "марка-вовчок"),
  street("Ринок пл.", "площа", "ринок"),
  street("Свободи бульв.", "бульвар", "свободи"),
  street("Свободи просп.", "проспект", "свободи"),
  street('СТ"Урожай"', "вулиця", "ст урожай"),
];
const found = (query: string) => matchStreets(STREETS, query).map((item) => item.name);

describe("a house number in the street field", () => {
  it.each(["15", "5", "15а", "15-А", "15 а", "15/2", "12/3А", "5.7", "5 7", "1-3"])(
    "is left out of the search and carried over: %s", (house) => {
      for (const query of [`Городоцька ${house}`, `вул. Городоцька, ${house}`, `Городоцька, буд. ${house}`]) {
        expect(found(query)).toEqual(["Городоцька"]);
        expect(typedHouse(query, "Городоцька")).toBe(house);
      }
    });

  it.each([
    ["20 Березня", "20 Березня"], ["1 Травня", "1 Травня (Загвіздя)"], ["5 лінія", "5 лінія проїзд"],
    ["Заозерний пров. 1-й", "Заозерний пров. 1-й"], ["Заозерний 1", "Заозерний пров. 1-й"],
    ["Зіркова 1 (Гаї)", "Зіркова 1 (Гаї)"], ["Зіркова 1", "Зіркова 1 (Гаї)"],
  ])("is not taken from a name: %s", (query, name) => {
    expect(found(query)).toEqual([name]);
    expect(typedHouse(query, name)).toBe("");
  });

  it.each([
    ["20 Березня 20", "20 Березня", "20"], ["1 Травня 7", "1 Травня (Загвіздя)", "7"],
    ["Заозерний пров. 1-й 15", "Заозерний пров. 1-й", "15"],
  ])("is taken after a name with a number: %s", (query, name, house) => {
    expect(found(query)).toEqual([name]);
    expect(typedHouse(query, name)).toBe(house);
  });

  it("needs a street before it", () => {
    expect(splitHouse("15")).toEqual({ street: "15", house: "" });
    expect(splitHouse("Городоцька")).toEqual({ street: "Городоцька", house: "" });
  });
});

describe("marks and spellings", () => {
  it.each(["деревянка", "дерев'янка", "дерев’янка", "дерев´янка", 'дерев"янка', "дерев`янка", "дерев'"])(
    "reads any apostrophe or none: %s", (query) => {
      expect(found(query)).toEqual(["Генерала Деревʼянка"]);
    });

  it("still reads \" as a quote mark", () => {
    expect(found('СТ"Урожай"')).toEqual(['СТ"Урожай"']);
  });

  it.each(["1й заозерний", "Заозерний 1й", "Заозерний 1–й", "Заозерний 1-"])("reads «%s» as 1-й", (query) => {
    expect(found(query)).toEqual(["Заозерний пров. 1-й"]);
  });

  it("reads any dash, also between the parts of a name", () => {
    expect(found("Марка–Вовчок")).toEqual(["Марка-Вовчок"]);
    expect(found("Академіка—Янгеля")).toEqual(["Академіка Янгеля"]);
  });

  it("knows «пр-кт», «бул-р» and «майдан»", () => {
    expect(found("пр-кт Свободи")[0]).toBe("Свободи просп.");
    expect(found("бул-р")).toEqual(["Свободи бульв."]);
    expect(found("майдан")).toEqual(["Ринок пл."]);
    expect(found("майдан Ринок")).toEqual(["Ринок пл."]);
    expect(found("ма")).toEqual(["Мазепи І.", "Марка-Вовчок"]);
  });
});

describe("letters of another keyboard", () => {
  it.each([
    ["Свободы", ["Свободи бульв.", "Свободи просп."]], ["Свободы 15", ["Свободи бульв.", "Свободи просп."]],
    ["Академика", ["Академіка Янгеля"]], ["Алее", ["Алеї"]], ["Зiркова", ["Зіркова 1 (Гаї)"]],
  ])("finds %s", (query, names) => {
    expect(found(query)).toEqual(names);
  });

  it("are used only when nothing is found", () => {
    const two = [street("Лисенка", "вулиця", "лисенка"), street("Лісова", "вулиця", "лісова")];
    expect(matchStreets(two, "ли").map((item) => item.name)).toEqual(["Лисенка"]);
    expect(matchStreets(two, "лисова").map((item) => item.name)).toEqual(["Лісова"]);
    expect(matchStreets(two, "Жовтнева")).toEqual([]);
  });
});
