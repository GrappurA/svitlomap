// Pure, strict parsing of POST /api/alerts and /api/alerts/off bodies.
import {
  type AlertLine, type AlertOffRequest, type AlertRequest, cityForPoint, DATA_CITIES,
  dataCityById, inServiceArea, type Point, type PushSubscriptionData,
} from "@svitlomap/shared";
import { fromBase64url } from "../push/base64url.ts";
import { pushEndpoint } from "../push/endpoint.ts";
import { isRawPublic } from "../push/keys.ts";
import { object, parseDevice, parsePoint, parseSubqueues } from "../reports/validate.ts";

/** A subscription endpoint alone may take several hundred bytes. */
export const ALERT_BODY_BYTES = 3072;

const LINE_ID = /^[A-Za-z0-9_-]{1,64}$/;

export const parseLineId = (value: unknown): string | null =>
  typeof value === "string" && LINE_ID.test(value) ? value : null;

function parseSubscription(value: unknown): PushSubscriptionData | null {
  const data = object(value, ["endpoint", "p256dh", "auth"]);
  if (!data || typeof data.p256dh !== "string" || typeof data.auth !== "string") return null;
  const endpoint = pushEndpoint(data.endpoint);
  const keyOk = isRawPublic(fromBase64url(data.p256dh));
  const authOk = fromBase64url(data.auth)?.byteLength === 16;
  return endpoint && keyOk && authOk ? { endpoint, p256dh: data.p256dh, auth: data.auth } : null;
}

const LINE_KEYS = ["id", "lat", "lon", "subqueues"];

/** The city named in the body, else the one the point is in, else Lviv (older app copies). */
function lineCity(named: unknown, point: Point | null): string | null {
  if (named !== undefined) return dataCityById(named)?.id ?? null;
  return (point && cityForPoint(point, DATA_CITIES)?.id) || "lviv";
}

/** A line without a mapped building sends both lat and lon as null: schedule pushes only. */
function parseLine(value: unknown): AlertLine | "bad_request" | "outside_area" {
  const line = object(value, LINE_KEYS) ?? object(value, [...LINE_KEYS, "city"]);
  const id = parseLineId(line?.id);
  const noPoint = line?.lat === null && line?.lon === null;
  const point = line && !noPoint ? parsePoint({ lat: line.lat, lon: line.lon }) : null;
  const subqueues = line && parseSubqueues(line.subqueues, 1);
  const city = line && lineCity(line.city, point);
  if (!id || !(point || noPoint) || !subqueues || !city) return "bad_request";
  if (point && !inServiceArea(point)) return "outside_area";
  return { id, lat: point?.lat ?? null, lon: point?.lon ?? null, subqueues, city };
}

export function parseAlertRequest(body: unknown): AlertRequest | "bad_request" | "outside_area" {
  const request = object(body, ["device", "subscription", "line"]);
  if (!request) return "bad_request";
  const device = parseDevice(request.device);
  const subscription = parseSubscription(request.subscription);
  const line = parseLine(request.line);
  if (!device || !subscription || line === "bad_request") return "bad_request";
  if (line === "outside_area") return line;
  return { device, subscription, line };
}

export function parseAlertOffRequest(body: unknown): AlertOffRequest | null {
  const request = object(body, ["device", "lineId"]);
  const device = parseDevice(request?.device);
  const lineId = parseLineId(request?.lineId);
  return device && lineId ? { device, lineId } : null;
}
