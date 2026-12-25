// The cities the app knows (docs/next-features-plan.md, feature 2). Only live cities count for
// users; `test` is a hidden stand-in with a made-up box and Lviv's data, switched on per phone
// with `?testcity=1`, so a city can be checked before it is live.
import type { Point } from "./geo.ts";

export interface AreaBox { minLat: number; maxLat: number; minLon: number; maxLon: number }

export interface City {
  id: string;                    // the path of a link: svitlomap.online/<id>
  name: string;                  // «Львів»
  nameAcc: string;               // «Львів», «Вінницю»: after «Відкрито»
  dataCity: string;              // which set under /data/<dataCity>/ it shows
  center: Point;
  areas: readonly AreaBox[];     // a phone inside one of these is in this city
  live: boolean;
  groups?: true;                 // its queues are «Група 1» to «Група 12» (group-label.ts)
}

export const CITIES: readonly City[] = [
  {
    id: "lviv", name: "Львів", nameAcc: "Львів", dataCity: "lviv",
    center: { lat: 49.8397, lon: 24.0297 }, live: true,
    areas: [
      { minLat: 49.765, maxLat: 49.905, minLon: 23.89, maxLon: 24.13 },   // Lviv
      { minLat: 49.771, maxLat: 49.798, minLon: 23.836, maxLon: 23.888 }, // Оброшине
    ],
  },
  {
    // Вінниця with Стрижавка (feature 3): one box holds both.
    id: "vinnytsia", name: "Вінниця", nameAcc: "Вінницю", dataCity: "vinnytsia",
    center: { lat: 49.2331, lon: 28.4682 }, live: true,
    areas: [{ minLat: 49.185, maxLat: 49.335, minLon: 28.365, maxLon: 28.595 }],
  },
  {
    // The box is the import's (scripts/import/common/cities.py); it holds the near villages too.
    id: "ivano-frankivsk", name: "Івано-Франківськ", nameAcc: "Івано-Франківськ",
    dataCity: "ivano-frankivsk", center: { lat: 48.9225, lon: 24.7103 }, live: true,
    areas: [{ minLat: 48.855, maxLat: 48.975, minLon: 24.635, maxLon: 24.795 }],
  },
  {
    // Hidden until the user says, like Полтава below.
    id: "khmelnytskyi", name: "Хмельницький", nameAcc: "Хмельницький", dataCity: "khmelnytskyi",
    center: { lat: 49.4196, lon: 26.9794 }, live: false,
    areas: [{ minLat: 49.355, maxLat: 49.475, minLon: 26.885, maxLon: 27.105 }],
  },
  {
    id: "poltava", name: "Полтава", nameAcc: "Полтаву", dataCity: "poltava",
    center: { lat: 49.5897, lon: 34.5508 }, live: false,
    areas: [{ minLat: 49.525, maxLat: 49.685, minLon: 34.42, maxLon: 34.67 }],
  },
  {
    // Hidden until the user says. With the parts of near villages inside the box.
    id: "chernivtsi", name: "Чернівці", nameAcc: "Чернівці", dataCity: "chernivtsi",
    center: { lat: 48.2917, lon: 25.9352 }, live: false, groups: true,
    areas: [{ minLat: 48.235, maxLat: 48.4, minLon: 25.8, maxLon: 26.05 }],
  },
  {
    id: "test", name: "Тест", nameAcc: "Тест", dataCity: "lviv",
    center: { lat: 50.45, lon: 30.52 }, live: false,
    areas: [{ minLat: 50.4, maxLat: 50.5, minLon: 30.45, maxLon: 30.6 }],
  },
];

export const DEFAULT_CITY = "lviv";

/** Cities with data of their own (not the test stand-in), live or not yet. */
export const DATA_CITIES: readonly City[] = CITIES.filter((city) => city.dataCity === city.id);

/**
 * Where a place, report or alert may be: the boxes of every city with data, which the imports and
 * zones cover. A city not yet live counts too, so it can be checked before launch.
 */
export const SERVICE_AREAS: readonly AreaBox[] = DATA_CITIES.flatMap((city) => city.areas);

export function cityById(id: string | null | undefined): City | null {
  return CITIES.find((city) => city.id === id) ?? null;
}

/**
 * The cities that count on this phone: the live ones, and with the test switch on also `test` and
 * every city not yet live.
 */
export function activeCities(testOn: boolean): City[] {
  return CITIES.filter((city) => city.live || testOn);
}

/** A city with data of its own, by id; anything else (missing, unknown, `test`) → null. */
export function dataCityById(id: unknown): City | null {
  return DATA_CITIES.find((city) => city.id === id) ?? null;
}
