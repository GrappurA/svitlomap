-- D1 schema. Import scripts write seeds for streets, houses and places.
DROP TABLE IF EXISTS streets;
CREATE TABLE streets (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,   -- as LOE prints it
  type TEXT NOT NULL,   -- StreetType
  search TEXT NOT NULL, -- space-separated key words, including matched OSM names
  city TEXT NOT NULL DEFAULT 'lviv'  -- cities.ts id; Lviv's seed leaves it out
);

DROP TABLE IF EXISTS houses;
CREATE TABLE houses (
  street_id INTEGER NOT NULL,
  house TEXT NOT NULL,      -- display form
  house_key TEXT NOT NULL,  -- houseKey(house)
  subqueue TEXT NOT NULL,   -- "1.1" to "6.2"
  lat REAL,                 -- centroid of a matched OSM building; NULL if none
  lon REAL,
  city TEXT NOT NULL DEFAULT 'lviv',  -- as its street's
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
  city TEXT NOT NULL DEFAULT 'lviv',  -- cities.ts id (migrations/0004_city.sql)
  date TEXT NOT NULL,            -- YYYY-MM-DD the schedule is for
  source_updated_at TEXT,        -- the source's "as of" time, "YYYY-MM-DD HH:MM" Kyiv
  fetched_at TEXT NOT NULL,      -- ISO 8601 UTC
  groups_json TEXT NOT NULL,     -- Record<Subqueue, Outage[] | null>
  PRIMARY KEY (city, date)
);

CREATE TABLE IF NOT EXISTS fetch_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_attempt_at TEXT,
  last_success_at TEXT,
  last_error TEXT
);

-- Hours sources of the other cities (Вінниця: Svitlobot). fail_count counts failed runs in a row;
-- alarm_day is the Kyiv day the owner was last emailed about it; etags_json maps file → ETag.
CREATE TABLE IF NOT EXISTS city_fetch_state (
  city TEXT PRIMARY KEY,
  last_attempt_at TEXT,
  last_success_at TEXT,
  last_error TEXT,
  fail_count INTEGER NOT NULL DEFAULT 0,
  failing_since TEXT,
  alarm_day TEXT,
  etags_json TEXT
);

-- Nearest-house lookups for reports (db/targets.ts): a 0.001° east-west strip, then latitude.
-- Dropped with houses above, so re-created after each import.
CREATE INDEX IF NOT EXISTS houses_strip
  ON houses (CAST(lon * 1000 AS INTEGER), lat, lon, subqueue);

-- Phase 3. IF NOT EXISTS: re-running this file re-imports the tables above and keeps these.
-- Times are ISO 8601 UTC, so text order is time order. The cron job deletes rows after 24 hours.
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,       -- "power", "socket" or "crowd"
  value TEXT NOT NULL,      -- "on" or "off"
  subqueue TEXT,            -- power: NULL for a building with no subqueue
  building_id INTEGER,      -- power: NULL when sent from a saved line
  lat REAL NOT NULL,        -- the building's or place's position, never the phone's
  lon REAL NOT NULL,
  place_id TEXT,            -- socket and crowd only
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
  action TEXT NOT NULL,     -- "report", "place", "alert" or "feedback"
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_hits_key ON rate_hits (key, action, created_at);
CREATE INDEX IF NOT EXISTS rate_hits_time ON rate_hits (created_at);

-- Every report try, refused ones too, per hashed device or network and hour (db/rate-tries.ts).
CREATE TABLE IF NOT EXISTS rate_tries (
  key TEXT NOT NULL,
  hour TEXT NOT NULL,       -- "2026-12-20T14", UTC
  tries INTEGER NOT NULL,
  PRIMARY KEY (key, hour)
) WITHOUT ROWID;

-- A random salt per Kyiv day for hashing IPs; deleted with old data, so old hashes cannot be redone.
CREATE TABLE IF NOT EXISTS ip_salts (
  day TEXT PRIMARY KEY,     -- YYYY-MM-DD
  salt TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Phase 4: return alerts. Kept until switched off, until the push service drops the
-- subscription, or for 30 days after the app last sent the line (confirmed_at); the cron deletes
-- expired ones with their alert_sent rows.
CREATE TABLE IF NOT EXISTS alerts (
  device_hash TEXT NOT NULL,
  line_id TEXT NOT NULL,    -- the saved line's ID on the phone; its name never leaves the phone
  lat REAL,                 -- the saved address's building; NULL: schedule pushes only, no returns
  lon REAL,
  subqueues TEXT NOT NULL,  -- JSON array of Subqueue
  endpoint TEXT NOT NULL,   -- push subscription: https URL of a known push service
  p256dh TEXT NOT NULL,     -- base64url
  auth TEXT NOT NULL,       -- base64url
  created_at TEXT NOT NULL,  -- first sent
  confirmed_at TEXT NOT NULL,  -- last sent; the app re-sends active lines at most once a day
  city TEXT NOT NULL DEFAULT 'lviv',  -- whose schedule its pushes use (migrations/0004_city.sql)
  PRIMARY KEY (device_hash, line_id)
);
CREATE INDEX IF NOT EXISTS alerts_position ON alerts (lat, lon);
CREATE INDEX IF NOT EXISTS alerts_endpoint ON alerts (endpoint);
CREATE INDEX IF NOT EXISTS alerts_confirmed ON alerts (confirmed_at);

-- The last message per line and subqueue; another goes only for an outage that began after it,
-- and not within an hour. Holds no position, so turning an alert off keeps it (one message per
-- outage even across off and on); the cron prunes rows after a day.
CREATE TABLE IF NOT EXISTS alert_sent (
  device_hash TEXT NOT NULL,
  line_id TEXT NOT NULL,
  subqueue TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  prev_sent_at TEXT,        -- before the latest claim, restored if that push fails
  claim TEXT,               -- random ID of the latest claim
  PRIMARY KEY (device_hash, line_id, subqueue)
);
CREATE INDEX IF NOT EXISTS alert_sent_time ON alert_sent (sent_at);
-- Claims held too long are undone by each cron run (src/db/stale-claims.ts, migration 0006).
CREATE INDEX IF NOT EXISTS alert_sent_claimed ON alert_sent (sent_at) WHERE claim IS NOT NULL;

-- Schedule pushes (docs/schedule-alerts-plan.md), per hashed device. Holds no position.
-- kind "tomorrow", key the date: fingerprint is the LinePeriods[] JSON last sent.
-- kind "today", key the date: fingerprint is the LinePeriods[] JSON baseline; sent_count counts
--   today-changed pushes.
-- kind "warning", key "date|lineId|HH:MM": fingerprint is {"from","to"} epoch ms of the outage.
-- A claim keeps the previous fingerprint and count, restored if its push fails. sent_at is the
-- last write; the cron deletes rows after 2 days. Migration: migrations/0001_schedule_alerts.sql.
CREATE TABLE IF NOT EXISTS schedule_sent (
  device_hash TEXT NOT NULL,
  kind TEXT NOT NULL,
  key TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  sent_count INTEGER NOT NULL,
  sent_at TEXT NOT NULL,
  prev_fingerprint TEXT,    -- before the latest claim; NULL with prev_count when the claim inserted
  prev_count INTEGER,
  claim TEXT,               -- random ID of the latest claim
  PRIMARY KEY (device_hash, kind, key)
);
CREATE INDEX IF NOT EXISTS schedule_sent_time ON schedule_sent (sent_at);
CREATE INDEX IF NOT EXISTS schedule_sent_claimed ON schedule_sent (sent_at) WHERE claim IS NOT NULL;

-- Phase 5: messages from the in-app form. No device ID or IP is kept with them; the cron deletes
-- rows after 90 days.
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY,
  text TEXT NOT NULL,
  contact TEXT,              -- as typed, only if the sender gave one
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_time ON feedback (created_at);

-- vinnytsia_compare (the hours comparison job) was dropped by migrations/0003_drop_vinnytsia_compare.sql.

-- Temporary: Івано-Франківськ hours, Svitlobot next to the power company (migrations/0008_oeif_compare.sql).
CREATE TABLE IF NOT EXISTS oeif_compare (
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,                 -- YYYY-MM-DD Kyiv, the day compared
  checked_at TEXT NOT NULL,          -- first run that saw this
  last_seen_at TEXT NOT NULL,        -- latest run that saw the same
  runs INTEGER NOT NULL,             -- how many runs in a row saw it
  svitlobot_updated_at TEXT,         -- "YYYY-MM-DD HH:MM" Kyiv
  svitlobot TEXT,                    -- ScheduleGroups JSON, the copy users see; NULL when not stored
  oeif_updated_at TEXT,              -- the feed's createdAt, same form
  oeif TEXT,                         -- ScheduleGroups JSON; NULL when the feed failed
  raw TEXT,                          -- the 12 answers as given, JSON by subqueue
  matches TEXT,                      -- per subqueue: same|rounding|differ|one_missing|none
  summary TEXT NOT NULL,             -- the worst of matches, or error
  error TEXT
);
CREATE INDEX IF NOT EXISTS oeif_compare_day ON oeif_compare (day, id);

-- Outages by address from the power company (docs/vinnytsia-outages-plan.md): one row per city.
CREATE TABLE IF NOT EXISTS city_outages (
  city TEXT PRIMARY KEY,
  fetched_at TEXT NOT NULL,      -- ISO 8601 UTC, the last run that read every list
  source_hash TEXT NOT NULL,     -- of the rows read: the same rows are not matched again
  notices_json TEXT NOT NULL     -- OutageNotice[]
);

-- ГАВ warnings read from a company's channel (docs/gav-warning-plan.md): one row per city.
CREATE TABLE IF NOT EXISTS city_alerts (
  city TEXT PRIMARY KEY,
  fetched_at TEXT NOT NULL,  -- ISO 8601 UTC, the last run that read the page
  state_json TEXT NOT NULL   -- GavState
);
