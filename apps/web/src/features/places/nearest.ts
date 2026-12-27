// Pure choice and order of the places to charge at.
import {
  type MapPlace, placeReportState, type ReportedPlace, type ReportFeed,
  type ScheduleGroups, type Status,
} from "@svitlomap/shared";
import { kyivMoment, openState } from "./opening-hours.ts";

export const NEAREST_LIMIT = 30;

const ORDER: Record<Status, number> = { green: 0, grey: 1, yellow: 2, red: 3 };

export interface NearPlace {
  place: MapPlace;
  meters: number;
  state: ReportedPlace;
  hoursUnknown: boolean;
}

interface Coordinates { lat: number; lon: number }

/** Straight-line (haversine) distance. */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

export function formatDistance(meters: number): string {
  const rounded = Math.round(meters / 10) * 10;
  if (rounded < 1000) return `${rounded} м`;
  return `${(meters / 1000).toFixed(1).replace(".", ",")} км`;
}

/**
 * Places not known to be closed and without broken sockets, ordered green, grey, yellow, red
 * (reports included), then by distance. Among the places kept, full ones go last in their colour.
 */
export function rankNearest(
  places: readonly MapPlace[], origin: Coordinates, groups: ScheduleGroups | null,
  feed: ReportFeed, now: Date, limit = NEAREST_LIMIT,
): NearPlace[] {
  const moment = kyivMoment(now);
  const found: NearPlace[] = [];
  for (const place of places) {
    const open = openState(place.openingHours, moment);
    if (open === "closed") continue;
    const state = placeReportState(place, groups, feed, now);
    if (state.socket?.value === "off") continue;
    found.push({
      place,
      meters: distanceMeters(origin, place),
      state,
      hoursUnknown: open === "unknown",
    });
  }
  return found
    .sort((a, b) => ORDER[a.state.status] - ORDER[b.state.status] || a.meters - b.meters)
    .slice(0, limit)
    // After the cut, so a full place is never pushed off the list. The sort keeps distance order.
    .sort((a, b) => ORDER[a.state.status] - ORDER[b.state.status]
      || Number(a.state.seats?.value === "off") - Number(b.state.seats?.value === "off"));
}

export function routeUrl({ lat, lon }: Coordinates): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=walking`;
}
