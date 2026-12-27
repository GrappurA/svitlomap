import { describe, expect, it } from "vitest";
import {
  activeCities, CITIES, citiesByDistance, cityById, cityForPoint, dataCityById, inServiceArea,
  SERVICE_AREAS,
} from "../src/index.ts";

const LVIV = { lat: 49.84, lon: 24.03 };
const OBROSHYNE = { lat: 49.785, lon: 23.86 };
const KYIV = { lat: 50.45, lon: 30.52 };
const SEA = { lat: 40, lon: 0 };
const VINNYTSIA = { lat: 49.2331, lon: 28.4682 };
const STRYZHAVKA = { lat: 49.31, lon: 28.44 };

describe("the city list", () => {
  it("builds the service areas from every city with data, not the test city", () => {
    expect(SERVICE_AREAS).toEqual([
      ...cityById("lviv")!.areas, ...cityById("vinnytsia")!.areas,
      ...cityById("ivano-frankivsk")!.areas,
      ...cityById("khmelnytskyi")!.areas, ...cityById("poltava")!.areas,
      ...cityById("chernivtsi")!.areas,
    ]);
    expect(inServiceArea(KYIV)).toBe(false); // the test city is not a place to add places to
    expect(inServiceArea(OBROSHYNE)).toBe(true);
    expect(inServiceArea(VINNYTSIA)).toBe(true);
    expect(inServiceArea(STRYZHAVKA)).toBe(true);
  });

  it("counts hidden cities only when the test switch is on", () => {
    expect(activeCities(false).map((city) => city.id))
      .toEqual(["lviv", "vinnytsia", "ivano-frankivsk", "khmelnytskyi"]);
    expect(activeCities(true).map((city) => city.id))
      .toEqual(["lviv", "vinnytsia", "ivano-frankivsk", "khmelnytskyi", "poltava", "chernivtsi", "test"]);
    expect(CITIES.find((city) => city.id === "test")!.live).toBe(false);
    expect(CITIES.find((city) => city.id === "vinnytsia")!.live).toBe(true);
    expect(CITIES.find((city) => city.id === "ivano-frankivsk")!.live).toBe(true);
  });

  it("knows the cities with data of their own", () => {
    expect(dataCityById("vinnytsia")?.name).toBe("Вінниця");
    expect(dataCityById("lviv")?.id).toBe("lviv");
    expect(dataCityById("test")).toBeNull();
    expect(dataCityById(undefined)).toBeNull();
  });

  it("gives every city a data set, a name and a name after «Відкрито»", () => {
    for (const city of CITIES) expect([city.dataCity, city.name, city.nameAcc].every(Boolean)).toBe(true);
  });
});

describe("cityForPoint", () => {
  const both = activeCities(true);
  it("finds the city whose area holds the point, Оброшине included", () => {
    expect(cityForPoint(LVIV, both)?.id).toBe("lviv");
    expect(cityForPoint(OBROSHYNE, both)?.id).toBe("lviv");
    expect(cityForPoint(KYIV, both)?.id).toBe("test");
    expect(cityForPoint(STRYZHAVKA, both)?.id).toBe("vinnytsia");
  });
  it("is null outside every area, and the test city is unknown when off", () => {
    expect(cityForPoint(SEA, both)).toBeNull();
    expect(cityForPoint(KYIV, activeCities(false))).toBeNull();
  });
});

describe("citiesByDistance", () => {
  const both = activeCities(true);
  it("puts the nearest centre first", () => {
    expect(citiesByDistance(KYIV, both).map((city) => city.id))
      .toEqual(["test", "vinnytsia", "khmelnytskyi", "poltava", "chernivtsi", "ivano-frankivsk", "lviv"]);
    expect(citiesByDistance(LVIV, both).map((city) => city.id))
      .toEqual(["lviv", "ivano-frankivsk", "khmelnytskyi", "chernivtsi", "vinnytsia", "test", "poltava"]);
  });
  it("keeps the list's order without a point", () => {
    expect(citiesByDistance(null, both).map((city) => city.id))
      .toEqual(["lviv", "vinnytsia", "ivano-frankivsk", "khmelnytskyi", "poltava", "chernivtsi", "test"]);
  });
});
