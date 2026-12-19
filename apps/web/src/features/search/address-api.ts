// Asks the Worker about one address. Every failure is a value, never an exception.
import type { AddressAnswer } from "@svitlomap/shared";
import { getCity } from "../../city-data/current-city.ts";

export type Lookup =
  | { kind: "found"; answer: AddressAnswer }
  | { kind: "missing" }   // the address is not listed
  | { kind: "invalid" }   // the house number was not accepted
  | { kind: "busy" }      // too many requests from this network; try in a minute
  | { kind: "offline" }
  | { kind: "failed" };

export async function lookUpAddress(
  streetId: number, house: string, request: typeof fetch = fetch, city: string = getCity(),
): Promise<Lookup> {
  const query = new URLSearchParams({ street: String(streetId), house, city });
  let response: Response;
  try {
    response = await request(`/api/address?${query}`);
  } catch {
    return { kind: "offline" };
  }
  if (response.status === 404) return { kind: "missing" };
  if (response.status === 400) return { kind: "invalid" };
  if (response.status === 429) return { kind: "busy" };
  if (!response.ok) return { kind: "failed" };
  try {
    const answer = (await response.json()) as AddressAnswer;
    return Array.isArray(answer?.subqueues) && answer.street
      ? { kind: "found", answer }
      : { kind: "failed" };
  } catch {
    return { kind: "failed" };
  }
}
