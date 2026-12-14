// Pure data for the places layer and its popup.
import type { FeatureCollection, Point as GeoPoint } from "geojson";
import {
  type MapPlace, type ReportFeed, type ReportedPlace, type ScheduleGroups,
  type Status, placeReportState,
} from "@svitlomap/shared";

/** Higher is drawn on top: powered places are the ones people look for. */
export const STATUS_SORT: Record<Status, number> = { green: 3, yellow: 2, grey: 1, red: 0 };

export interface PlaceProps { id: string; s: Status; k: number }

export function routeUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=walking`;
}

/** Schedule, power reports and socket reports together («не працюють» is red). */
export function stateOf(
  place: MapPlace, groups: ScheduleGroups | null, feed: ReportFeed, now: Date,
): ReportedPlace {
  return placeReportState(place, groups, feed, now);
}

/** Point features carrying only the id and the status; the rest is looked up on tap. */
export function placeFeatures(
  places: readonly MapPlace[], groups: ScheduleGroups | null, feed: ReportFeed, now: Date,
): FeatureCollection<GeoPoint, PlaceProps> {
  return {
    type: "FeatureCollection",
    features: places.map((place) => {
      const s = stateOf(place, groups, feed, now).status;
      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: [place.lon, place.lat] },
        properties: { id: place.id, s, k: STATUS_SORT[s] },
      };
    }),
  };
}

/** Changes only when some place changes colour, so the source is not reset every minute. */
export function statusKey(collection: FeatureCollection<GeoPoint, PlaceProps>): string {
  return collection.features.map((f) => f.properties.k).join("");
}
