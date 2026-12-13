export type Subqueue = `${1 | 2 | 3 | 4 | 5 | 6}.${1 | 2}`;

export type StreetType =
  | "вулиця" | "проспект" | "площа" | "провулок" | "бульвар"
  | "узвіз" | "шосе" | "тупик" | "алея" | "дорога" | "проїзд";

export type PlaceCategory = "cafe" | "restaurant" | "fast_food" | "bar" | "library";

/** Kyiv wall-clock times, "HH:MM". An outage ending at midnight has to: "24:00". */
export interface Outage { from: string; to: string }

/** GET /api/streets?q=  (at most 20) */
export interface Street { id: number; name: string; type: StreetType }

/** null outages means unknown: never show it as "power on". */
export interface SubqueueSchedule { subqueue: Subqueue; outages: Outage[] | null }

/** GET /api/address?street=<id>&house=<number>  (404 if the house is not listed) */
export interface AddressAnswer {
  street: Street;
  house: string;
  date: string;                    // today in Kyiv, YYYY-MM-DD
  subqueues: SubqueueSchedule[];   // all of them when an address has several
  sourceUpdatedAt: string | null;
  lastSuccessAt: string | null;    // ISO 8601 UTC
  stale: boolean;                  // no copy of today's schedule under 60 minutes old; outages are null
}

/** GET /api/places?bbox=minLon,minLat,maxLon,maxLat */
export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  lat: number;
  lon: number;
  openingHours: string | null;
  source: "osm" | "overture";
}
