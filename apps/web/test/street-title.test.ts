import type { StreetType } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { addressLabel, streetTitle } from "../src/features/search/address-text.ts";

const title = (type: StreetType, name: string) => streetTitle({ id: 1, name, type });

describe("streetTitle", () => {
  it.each<[StreetType, string, string]>([
    ["проспект", "Свободи. просп.", "проспект Свободи"],
    ["проспект", "Шевченка Т. (просп.)", "проспект Шевченка Т."],
    ["бульвар", "Марко Вовчок бульв.", "бульвар Марко Вовчок"],
    ["площа", "Маланюка Є. пл.", "площа Маланюка Є."],
    ["площа", "Григоренка П. ген. пл.", "площа Григоренка П. ген."],
    ["провулок", "Заозерний пров.4-й", "провулок Заозерний 4-й"],
    ["провулок", "Алеї пров. 1-й (Стрижавка)", "провулок Алеї 1-й (Стрижавка)"],
    ["провулок", "Гризодубової пров. (Стрижавка)", "провулок Гризодубової (Стрижавка)"],
    ["шосе", "Барське шосе", "шосе Барське"],
    ["проїзд", "1 лінія проїзд", "проїзд 1 лінія"],
    ["тупик", "тупик 3-й", "тупик 3-й"],
    ["вулиця", "вул.Івана Павла ІІ", "вулиця Івана Павла ІІ"],
  ])("says the type once: %s, %s", (type, name, shown) => {
    expect(title(type, name)).toBe(shown);
  });

  it("keeps names without their own type, another type's word, and a name that is only a type", () => {
    expect(title("вулиця", "20 Березня")).toBe("вулиця 20 Березня");
    expect(title("вулиця", "Вічевий майдан")).toBe("вулиця Вічевий майдан");
    expect(title("вулиця", "Площанська")).toBe("вулиця Площанська");
    expect(title("вулиця", "Шевченка Т.")).toBe("вулиця Шевченка Т.");
    expect(title("дорога", "Дорога")).toBe("дорога Дорога");
  });

  it("is used in the label that is saved", () => {
    expect(addressLabel({ id: 1, name: "Ринок. пл.", type: "площа" }, "5")).toBe("площа Ринок, 5");
  });
});
