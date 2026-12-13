// Pure texts and values built from a street, an address answer and today's outages.
import type { AddressAnswer, Outage, Street } from "@svitlomap/shared";

export function streetTitle(street: Street): string {
  return `${street.type} ${street.name}`;
}

export function addressLabel(street: Street, house: string): string {
  return `${streetTitle(street)}, ${house}`;
}

export function answerPoint({ lat, lon }: AddressAnswer): { lat: number; lon: number } | null {
  return typeof lat === "number" && typeof lon === "number" &&
    Number.isFinite(lat) && Number.isFinite(lon)
    ? { lat, lon }
    : null;
}

export function outagesText(outages: Outage[] | null): string {
  if (outages === null) return "графік на сьогодні невідомий";
  if (!outages.length) return "сьогодні без відключень";
  const times = outages.map(({ from, to }) => `${from}–${to}`).sort();
  return `відключення сьогодні: ${times.join(", ")}`;
}
