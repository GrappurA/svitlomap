// A company's outage rows, matched to our houses. Shared by every city that has such a list.
import type { OutageNotice } from "@svitlomap/shared";
import { housePositions } from "../db/city-outages.ts";

export interface RowStreet { settlement: string; street: string; houses: string[] }

/** By settlement, as the company writes it: finds our street's id, or null when it is not certain. */
export type Finders = ReadonlyMap<string, (street: string) => number | null>;

export interface PlacedRows {
  notices: OutageNotice[];
  houses: number;
  placed: number;
  unknown: string[];
}

type ListRow = Omit<OutageNotice, "points">;

export async function placeListRows<Row extends ListRow>(
  db: D1Database, city: string, finders: Finders, rows: readonly Row[],
  streetsOf: (row: Row) => RowStreet[],
): Promise<PlacedRows> {
  const unknown = new Set<string>();
  let houses = 0;
  const wanted = rows.map((row) => ({
    row,
    keys: streetsOf(row).flatMap(({ settlement, street, houses: numbers }) => {
      const finder = finders.get(settlement);
      if (!finder) return []; // a village we do not cover
      houses += numbers.length;
      const id = finder(street);
      if (id === null) unknown.add(street);
      return id === null ? [] : numbers.map((house) => ({ id, key: `${id}/${house}` }));
    }),
  }));
  const ids = [...new Set(wanted.flatMap(({ keys }) => keys.map((one) => one.id)))];
  const positions = await housePositions(db, city, ids);
  let placed = 0;
  const notices = wanted.map(({ row: { id, kind, from, until, confirmed }, keys }): OutageNotice => {
    const points = keys.flatMap(({ key }) => {
      const at = positions.get(key);
      return at ? [at] : [];
    });
    placed += points.length;
    return { id, kind, from, until, confirmed, points: [...new Map(points.map((p) => [p.join(), p])).values()] };
  });
  return { notices: notices.filter((one) => one.points.length), houses, placed, unknown: [...unknown] };
}

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
