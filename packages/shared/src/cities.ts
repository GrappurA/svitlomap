// The cities the app knows (docs/next-features-plan.md, feature 2). Only live cities count for
// users; `test` is a hidden stand-in with a made-up box and Lviv's data, switched on per phone
// with `?testcity=1`, so the several-city screens can be checked while only Lviv has data.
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
    id: "test", name: "Тест", nameAcc: "Тест", dataCity: "lviv",
    center: { lat: 50.45, lon: 30.52 }, live: false,
    areas: [{ minLat: 50.4, maxLat: 50.5, minLon: 30.45, maxLon: 30.6 }],
  },
];

export const DEFAULT_CITY = "lviv";

/** Where a place may be added: the live cities' boxes, which the imports and zones cover. */
export const SERVICE_AREAS: readonly AreaBox[] =
  CITIES.filter((city) => city.live).flatMap((city) => city.areas);

export function cityById(id: string | null | undefined): City | null {
  return CITIES.find((city) => city.id === id) ?? null;
}

/** The cities that count on this phone: the live ones, and `test` when it is switched on. */
export function activeCities(testOn: boolean): City[] {
  return CITIES.filter((city) => city.live || (testOn && city.id === "test"));
}
