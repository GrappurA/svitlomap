-- D1 schema. Import scripts write seeds for streets, houses and places.
DROP TABLE IF EXISTS streets;
CREATE TABLE streets (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,   -- as LOE prints it
  type TEXT NOT NULL,   -- StreetType
  search TEXT NOT NULL  -- space-separated key words, including matched OSM names
);

DROP TABLE IF EXISTS houses;
CREATE TABLE houses (
  street_id INTEGER NOT NULL,
  house TEXT NOT NULL,      -- display form
  house_key TEXT NOT NULL,  -- houseKey(house)
  subqueue TEXT NOT NULL,   -- "1.1" to "6.2"
  lat REAL,                 -- centroid of a matched OSM building; NULL if none
  lon REAL,
  PRIMARY KEY (street_id, house_key, subqueue)
);

DROP TABLE IF EXISTS places;
CREATE TABLE places (
  id TEXT PRIMARY KEY,      -- "osm:node/1" or "overture:<id>"
  name TEXT NOT NULL,
  category TEXT NOT NULL,   -- PlaceCategory
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  opening_hours TEXT,
  source TEXT NOT NULL      -- "osm" or "overture"
);
CREATE INDEX places_position ON places (lat, lon);

CREATE TABLE IF NOT EXISTS schedules (
  date TEXT PRIMARY KEY,         -- YYYY-MM-DD the schedule is for
  source_updated_at TEXT,        -- LOE's "as of" time, "YYYY-MM-DD HH:MM" Kyiv
  fetched_at TEXT NOT NULL,      -- ISO 8601 UTC
  groups_json TEXT NOT NULL      -- Record<Subqueue, Outage[] | null>
);

CREATE TABLE IF NOT EXISTS fetch_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_attempt_at TEXT,
  last_success_at TEXT,
  last_error TEXT
);
