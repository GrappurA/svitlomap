// The hidden test city (packages/shared/src/cities.ts): `?testcity=1` turns it on for this phone,
// `?testcity=0` off. Never linked from anywhere. Without it only the live cities count.
import { activeCities, type City } from "@svitlomap/shared";

const KEY = "svitlomap.testcity";

/** Pure: true / false for `?testcity=1` / `?testcity=0`, null when the query says nothing. */
export function testCityParam(search: string): boolean | null {
  const value = new URLSearchParams(search).get("testcity");
  return value === "1" ? true : value === "0" ? false : null;
}

function readFlag(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

let on = false;

/** Called once at start, before anything asks which cities count. */
export function applyTestCityParam(search = location.search): void {
  const asked = testCityParam(search);
  on = asked ?? readFlag();
  if (asked === null) return;
  try {
    if (asked) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // No storage: the switch lasts until the page is closed.
  }
}

export function activeCitiesNow(): City[] {
  return activeCities(on);
}

/** More than one city counts: only then does the picker, the chip or any ask exist. */
export function severalCities(): boolean {
  return activeCitiesNow().length > 1;
}
