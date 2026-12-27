// Which listed house numbers to suggest for what was typed. Pure logic.
import { houseKey } from "@svitlomap/shared";
import { cleanHouse } from "./house-input.ts";

const MAX_SUGGESTIONS = 12;

/** Leading number, then the rest, so 5 < 5-А < 5/1 < 12. */
function order(house: string): [number, string] {
  const key = houseKey(house);
  const digits = /^\d+/.exec(key)?.[0] ?? "";
  return [digits ? Number(digits) : Number.MAX_SAFE_INTEGER, key.slice(digits.length)];
}

function compare(a: string, b: string): number {
  const [na, ra] = order(a);
  const [nb, rb] = order(b);
  // Letters before parts after a slash: 5-А and 5-Б sit next to 5.
  return na - nb || Number(ra.startsWith("/")) - Number(rb.startsWith("/"))
    || ra.localeCompare(rb, "uk");
}

/**
 * Houses starting with the typed number: the same number with a letter or part first
 * (5 → 5, 5-А, 5/1), then longer numbers (50, 51…).
 */
export function matchHouses(houses: string[], typed: string): string[] {
  const key = houseKey(cleanHouse(typed));
  if (!key) return [];
  const same: string[] = [];
  const longer: string[] = [];
  for (const house of houses) {
    const candidate = houseKey(house);
    if (!candidate.startsWith(key)) continue;
    const next = candidate.charAt(key.length);
    (/\d/.test(next) && /\d$/.test(key) ? longer : same).push(house);
  }
  return [...same.sort(compare), ...longer.sort(compare)].slice(0, MAX_SUGGESTIONS);
}
