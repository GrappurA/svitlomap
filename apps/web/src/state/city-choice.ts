// The city choice kept on this phone: which city, whether the phone found it (`auto`) or the
// person chose it (`hand`), and whether the last location request worked. One key.
export interface CityChoice { city: string; by: "auto" | "hand"; locationOk: boolean }

const KEY = "svitlomap.city-choice";

export function parseChoice(raw: string | null): CityChoice | null {
  if (!raw) return null;
  try {
    const { city, by, locationOk } = JSON.parse(raw) as Partial<CityChoice>;
    if (typeof city !== "string" || !city) return null;
    if (by !== "auto" && by !== "hand") return null;
    return { city, by, locationOk: locationOk !== false };
  } catch {
    return null;
  }
}

export function readChoice(): CityChoice | null {
  try {
    return parseChoice(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function writeChoice(choice: CityChoice): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {
    // No storage: the next start decides again.
  }
}
