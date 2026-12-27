// Pure, strict parsing of a POST /api/reports body. Anything unexpected is refused.
import {
  type Point, type ReportRequest, type ReportTarget, type ReportValue, type Subqueue, SUBQUEUES,
} from "@svitlomap/shared";

type Json = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PLACE_ID = /^[\w:./-]{1,100}$/;

/** The object, only when it has exactly these keys. */
export function object(value: unknown, keys: readonly string[]): Json | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const own = Object.keys(value);
  const exact = own.length === keys.length && keys.every((key) => own.includes(key));
  return exact ? (value as Json) : null;
}

function inRange(value: unknown, limit: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
}

export function parsePoint(value: unknown): Point | null {
  const point = object(value, ["lat", "lon"]);
  if (!point || !inRange(point.lat, 90) || !inRange(point.lon, 180)) return null;
  return { lat: point.lat, lon: point.lon };
}

export function parseDevice(value: unknown): string | null {
  return typeof value === "string" && UUID.test(value) ? value.toLowerCase() : null;
}

function parseValue(value: unknown): ReportValue | null {
  return value === "on" || value === "off" ? value : null;
}

/** Distinct, known subqueues; `minimum` 1 for a line, 0 for a building. */
export function parseSubqueues(value: unknown, minimum: number): Subqueue[] | null {
  if (!Array.isArray(value) || value.length < minimum || value.length > SUBQUEUES.length) {
    return null;
  }
  const known = value.every((item) => SUBQUEUES.includes(item as Subqueue));
  return known && new Set(value).size === value.length ? (value as Subqueue[]) : null;
}

function parseTarget(value: unknown): ReportTarget | null {
  const type = (value as Json | null)?.type;
  if (type === "building") {
    const target = object(value, ["type", "buildingId", "lat", "lon", "subqueues"]);
    const position = target && parsePoint({ lat: target.lat, lon: target.lon });
    const subqueues = target && parseSubqueues(target.subqueues, 0);
    const id = target?.buildingId;
    if (!position || !subqueues || !Number.isSafeInteger(id) || (id as number) < 0) return null;
    return { type, buildingId: id as number, ...position, subqueues };
  }
  if (type === "line") {
    const subqueues = parseSubqueues(object(value, ["type", "subqueues"])?.subqueues, 1);
    return subqueues && { type, subqueues };
  }
  if (type === "place" || type === "crowd") {
    const placeId = object(value, ["type", "placeId"])?.placeId;
    return typeof placeId === "string" && PLACE_ID.test(placeId) ? { type, placeId } : null;
  }
  return null;
}

export function parseReportRequest(body: unknown): ReportRequest | null {
  const request = object(body, ["device", "phone", "value", "target"]);
  if (!request) return null;
  const device = parseDevice(request.device);
  const phone = parsePoint(request.phone);
  const value = parseValue(request.value);
  const target = parseTarget(request.target);
  return device && phone && value && target ? { device, phone, value, target } : null;
}
