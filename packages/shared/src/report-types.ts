// The contract of /api/reports and /api/places between the Worker and the web app.
import type { Point } from "./geo.ts";
import type { MapPlace, PlaceCategory, Subqueue } from "./types.ts";

/** "on": є світло / розетки працюють. "off": немає / не працюють. */
export type ReportValue = "on" | "off";

export interface PowerReport {
  subqueue: Subqueue | null;  // null: a building with no subqueue
  buildingId: number | null;  // null: sent from a saved line
  lat: number;                // the building's position, never the phone's
  lon: number;
  value: ReportValue;
  device: number;             // numbers devices within one answer only
  at: string;                 // ISO 8601 UTC
}

export interface SocketReport { placeId: string; value: ReportValue; at: string }
/** Free seats at a place. "on": є місце, "off": немає місць. Says nothing about power. */
export type CrowdReport = SocketReport;

/** GET /api/reports: only reports that can still count. */
export interface ReportFeed {
  power: PowerReport[];
  sockets: SocketReport[];
  crowds: CrowdReport[];
  places: MapPlace[];         // user places, source "user"
}

export type ReportTarget =
  | { type: "building"; buildingId: number; lat: number; lon: number; subqueues: Subqueue[] }
  | { type: "line"; subqueues: Subqueue[] }  // stored at the nearest such house to the phone
  | { type: "place"; placeId: string }   // sockets
  | { type: "crowd"; placeId: string };  // free seats

/** POST /api/reports, answered 201 {}. "place" targets are socket reports, "crowd" ones
 * free seats, others power. */
export interface ReportRequest {
  device: string;             // random UUID kept on the phone
  phone: Point;               // checked, then dropped
  value: ReportValue;
  target: ReportTarget;
}

/** POST /api/places, answered 201 with the MapPlace. */
export interface PlaceRequest {
  device: string;
  name: string;
  category: PlaceCategory;
  lat: number;
  lon: number;
}

/** The "error" field of a refused POST. */
export type ReportError =
  | "bad_request"    // 400
  | "too_far"        // 403: the phone is over 300 m from the target
  | "not_found"      // 404: no such place, or no listed house of that subqueue there
  | "too_large"      // 413
  | "outside_area"   // 422: a new place outside the Lviv area
  | "rate_limited";  // 429
