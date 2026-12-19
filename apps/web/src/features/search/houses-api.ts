import { getCity } from "../../city-data/current-city.ts";
// A street's house numbers from the Worker, for suggestions. Failures give an empty list:
// suggestions are a help, the search itself still works.
export async function loadHouses(
  streetId: number, request: typeof fetch = fetch, city: string = getCity(),
): Promise<string[]> {
  try {
    const response = await request(`/api/houses?street=${streetId}&city=${encodeURIComponent(city)}`);
    if (!response.ok) return [];
    const houses: unknown = await response.json();
    return Array.isArray(houses) ? houses.filter((h): h is string => typeof h === "string") : [];
  } catch {
    return [];
  }
}
