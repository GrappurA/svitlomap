// Pure: stored rows to the public feed. Device hashes become numbers valid in one answer only.
import {
  type MapPlace, type PlaceCategory, type ReportFeed, type Subqueue, SUBQUEUES,
} from "@svitlomap/shared";
import type { PowerRow, SocketRow, UserPlaceRow } from "../db/reports.ts";

const isSubqueue = (value: unknown): value is Subqueue => SUBQUEUES.includes(value as Subqueue);

function parseSubqueues(text: string): Subqueue[] {
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? list.filter(isSubqueue) : [];
  } catch {
    return [];
  }
}

function userPlace(row: UserPlaceRow): MapPlace {
  return {
    id: row.id, name: row.name, category: row.category as PlaceCategory, lat: row.lat,
    lon: row.lon, openingHours: null, source: "user", subqueues: parseSubqueues(row.subqueues),
    generator: false,
  };
}

export function buildFeed(rows: {
  power: readonly PowerRow[]; sockets: readonly SocketRow[]; crowds: readonly SocketRow[];
  places: readonly UserPlaceRow[];
}): ReportFeed {
  const devices = new Map<string, number>();
  const number = (hash: string) => {
    if (!devices.has(hash)) devices.set(hash, devices.size + 1);
    return devices.get(hash)!;
  };
  return {
    power: rows.power.map(({ subqueue, buildingId, lat, lon, value, deviceHash, at }) => ({
      subqueue: isSubqueue(subqueue) ? subqueue : null,
      buildingId, lat, lon, value, device: number(deviceHash), at,
    })),
    sockets: rows.sockets.map(({ placeId, value, at }) => ({ placeId, value, at })),
    crowds: rows.crowds.map(({ placeId, value, at }) => ({ placeId, value, at })),
    places: rows.places.map(userPlace),
  };
}
