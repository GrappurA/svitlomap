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

-- Nearest-house lookups for reports. Dropped with houses above, so re-created after each import.
CREATE INDEX IF NOT EXISTS houses_position ON houses (lat, lon);

-- Phase 3. IF NOT EXISTS: re-running this file re-imports the tables above and keeps these.
-- Times are ISO 8601 UTC, so text order is time order. The cron job deletes rows after 24 hours.
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,       -- "power" or "socket"
  value TEXT NOT NULL,      -- "on" or "off"
  subqueue TEXT,            -- power: NULL for a building with no subqueue
  building_id INTEGER,      -- power: NULL when sent from a saved line
  lat REAL NOT NULL,        -- the building's or place's position, never the phone's
  lon REAL NOT NULL,
  place_id TEXT,            -- socket only
  device_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_kind_time ON reports (kind, created_at);
CREATE INDEX IF NOT EXISTS reports_device ON reports (device_hash, created_at);

CREATE TABLE IF NOT EXISTS user_places (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,   -- PlaceCategory
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  subqueues TEXT NOT NULL,  -- JSON array of Subqueue, empty when unknown
  device_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- One row per accepted write, per hashed device and per hashed IP.
CREATE TABLE IF NOT EXISTS rate_hits (
  key TEXT NOT NULL,
  action TEXT NOT NULL,     -- "report" or "place"
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_hits_key ON rate_hits (key, action, created_at);
CREATE INDEX IF NOT EXISTS rate_hits_time ON rate_hits (created_at);

-- A random salt per Kyiv day for hashing IPs; deleted with old data, so old hashes cannot be redone.
CREATE TABLE IF NOT EXISTS ip_salts (
  day TEXT PRIMARY KEY,     -- YYYY-MM-DD
  salt TEXT NOT NULL,
  created_at TEXT NOT NULL
);
