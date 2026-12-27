import { getCity } from "../../city-data/current-city.ts";
// A street's house numbers from the Worker, for suggestions. Null when they could not be loaded:
// suggestions are a help, the search itself still works. An empty list means none are listed.
export async function loadHouses(
  streetId: number, request: typeof fetch = fetch, city: string = getCity(),
): Promise<string[] | null> {
  try {
    const response = await request(`/api/houses?street=${streetId}&city=${encodeURIComponent(city)}`);
    if (!response.ok) return null;
    const houses: unknown = await response.json();
    return Array.isArray(houses) ? houses.filter((h): h is string => typeof h === "string") : null;
  } catch {
    return null;
  }
}
