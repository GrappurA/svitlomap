// Pure, strict parsing of a POST /api/places body.
import {
  cleanPlaceName, inServiceArea, PLACE_CATEGORIES, type PlaceCategory, type PlaceRequest,
} from "@svitlomap/shared";
import { object, parseDevice, parsePoint } from "../reports/validate.ts";

export function parsePlaceRequest(
  body: unknown,
): PlaceRequest | "bad_request" | "outside_area" {
  const request = object(body, ["device", "name", "category", "lat", "lon"]);
  if (!request) return "bad_request";
  const device = parseDevice(request.device);
  const name = cleanPlaceName(request.name);
  const category = request.category as PlaceCategory;
  const point = parsePoint({ lat: request.lat, lon: request.lon });
  if (!device || !name || !point || !PLACE_CATEGORIES.includes(category)) return "bad_request";
  if (!inServiceArea(point)) return "outside_area";
  return { device, name, category, ...point };
}
