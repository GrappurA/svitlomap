// Pure data for the places layer and its popup.
import type { FeatureCollection, Point as GeoPoint } from "geojson";
import {
  type MapPlace, type PlaceCategory, type PowerState, type ScheduleGroups, type Status, placeState,
} from "@svitlomap/shared";

export const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  cafe: "Кав'ярня",
  restaurant: "Ресторан",
  fast_food: "Фастфуд",
  bar: "Бар",
  library: "Бібліотека",
};

/** Higher is drawn on top: powered places are the ones people look for. */
export const STATUS_SORT: Record<Status, number> = { green: 3, yellow: 2, grey: 1, red: 0 };

export interface PlaceProps { id: string; s: Status; k: number }

export function routeUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=walking`;
}

export function stateOf(place: MapPlace, groups: ScheduleGroups | null, now: Date): PowerState {
  return placeState(place.subqueues, place.generator, groups, now);
}

/** Point features carrying only the id and the status; the rest is looked up on tap. */
export function placeFeatures(
  places: readonly MapPlace[], groups: ScheduleGroups | null, now: Date,
): FeatureCollection<GeoPoint, PlaceProps> {
  return {
    type: "FeatureCollection",
    features: places.map((place) => {
      const s = stateOf(place, groups, now).status;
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
