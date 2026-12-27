export type Subqueue = `${1 | 2 | 3 | 4 | 5 | 6}.${1 | 2}`;

export type StreetType =
  | "вулиця" | "проспект" | "площа" | "провулок" | "бульвар"
  | "узвіз" | "шосе" | "тупик" | "алея" | "дорога" | "проїзд"
  | "завулок";

export type PlaceCategory = "cafe" | "restaurant" | "fast_food" | "bar" | "library" | "other";

/** Kyiv wall-clock times, "HH:MM". An outage ending at midnight has to: "24:00". */
export interface Outage { from: string; to: string }

/** A street, as in AddressAnswer. */
export interface Street { id: number; name: string; type: StreetType }

/** null outages means unknown: never show it as "power on". */
export interface SubqueueSchedule { subqueue: Subqueue; outages: Outage[] | null }

/** GET /api/address?street=<id>&house=<number>  (404 if the house is not listed) */
export interface AddressAnswer {
  street: Street;
  house: string;
  lat: number | null;              // null: no OSM building for this address
  lon: number | null;
  date: string;                    // today in Kyiv, YYYY-MM-DD
  subqueues: SubqueueSchedule[];   // all of them when an address has several
  sourceUpdatedAt: string | null;
  lastSuccessAt: string | null;    // ISO 8601 UTC
  stale: boolean;                  // no copy of today's schedule under 60 minutes old; outages are null
}

/** An imported or user-added place. */
export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  lat: number;
  lon: number;
  openingHours: string | null;
  source: "osm" | "overture" | "user";
}

/** Entry of the static /data/places.json. */
export interface MapPlace extends Place {
  subqueues: Subqueue[];  // empty means unknown
  generator: boolean;     // false until users can submit one (Phase 3)
}

/** Entry of the static /data/streets.json, ordered by name. */
export interface SearchStreet extends Street { search: string }

/** Tomorrow as LOE published it; absent until it is. */
export interface TomorrowSchedule {
  date: string;  // YYYY-MM-DD
  groups: Record<Subqueue, Outage[] | null>;
  sourceUpdatedAt: string | null;
}

/** GET /api/schedule: today's schedule in Kyiv, however old; fetchedAt says how old. */
export interface ScheduleAnswer {
  date: string;  // YYYY-MM-DD
  groups: Record<Subqueue, Outage[] | null> | null;  // null: no schedule for today
  sourceUpdatedAt: string | null;  // "YYYY-MM-DD HH:MM" Kyiv
  fetchedAt: string | null;        // ISO 8601 UTC
  tomorrow?: TomorrowSchedule | null;  // null or missing (older copies): not published yet
  notPublished?: true;             // no hours for today because the source has published none
}
