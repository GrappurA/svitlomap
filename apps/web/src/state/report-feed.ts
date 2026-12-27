// Pure: reading a /api/reports answer (from the network or the phone) into a ReportFeed.
// Anything damaged is dropped entry by entry, so one bad row never costs the whole feed.
import {
  type MapPlace, type PlaceCategory, type PowerReport, type ReportFeed, type ReportValue,
  PLACE_CATEGORIES, type SocketReport, type Subqueue, SUBQUEUES,
} from "@svitlomap/shared";

export const EMPTY_FEED: ReportFeed = { power: [], sockets: [], crowds: [], places: [] };

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const isValue = (value: unknown): value is ReportValue => value === "on" || value === "off";
const isSubqueue = (value: unknown): value is Subqueue => SUBQUEUES.includes(value as Subqueue);
const isTime = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value));

function power(item: unknown): PowerReport | null {
  if (!isObject(item)) return null;
  const { subqueue, buildingId, lat, lon, value, device, at } = item;
  if (subqueue !== null && !isSubqueue(subqueue)) return null;
  if (buildingId !== null && !isNumber(buildingId)) return null;
  if (!isNumber(lat) || !isNumber(lon) || !isValue(value) || !isNumber(device) || !isTime(at)) {
    return null;
  }
  return { subqueue, buildingId, lat, lon, value, device, at };
}

function socket(item: unknown): SocketReport | null {
  if (!isObject(item)) return null;
  const { placeId, value, at } = item;
  return typeof placeId === "string" && isValue(value) && isTime(at) ? { placeId, value, at } : null;
}

export function parsePlace(item: unknown): MapPlace | null {
  if (!isObject(item)) return null;
  const { id, name, category, lat, lon, openingHours, subqueues, generator } = item;
  if (typeof id !== "string" || typeof name !== "string" || !isNumber(lat) || !isNumber(lon)) {
    return null;
  }
  if (!PLACE_CATEGORIES.includes(category as PlaceCategory)) return null;
  if (!Array.isArray(subqueues) || !subqueues.every(isSubqueue)) return null;
  return {
    id, name, category: category as PlaceCategory, lat, lon,
    openingHours: typeof openingHours === "string" ? openingHours : null,
    source: "user", subqueues, generator: generator === true,
  };
}

function list<T>(value: unknown, read: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  return value.map(read).filter((item): item is T => item !== null);
}

/** A feed from JSON, or null when it is not a feed at all. */
export function parseFeed(value: unknown): ReportFeed | null {
  if (!isObject(value) || !Array.isArray(value.power)) return null;
  return {
    power: list(value.power, power),
    sockets: list(value.sockets, socket),
    crowds: list(value.crowds, socket),  // same shape; an older answer has none
    places: list(value.places, parsePlace),
  };
}

/** Equal keys mean equal feeds, so the held object can be kept. */
export function feedKey(feed: ReportFeed): string {
  return JSON.stringify(feed);
}
