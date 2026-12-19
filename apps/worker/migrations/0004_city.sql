-- Several cities with data (feature 3, docs/next-features-plan.md «Plan, feature 3»). VOE uses the
-- same subqueue labels as LOE, so rows that hold a subqueue say which city they are for. Existing
-- rows are Lviv's. Reports and added places need no city: they match by distance.
-- ADD COLUMN only changes the table's definition (no row writes); schedules is rebuilt because its
-- key changes. For a database made from schema.sql before this file; schema.sql already has all of it.
ALTER TABLE streets ADD COLUMN city TEXT NOT NULL DEFAULT 'lviv';
ALTER TABLE houses ADD COLUMN city TEXT NOT NULL DEFAULT 'lviv';
ALTER TABLE alerts ADD COLUMN city TEXT NOT NULL DEFAULT 'lviv';

CREATE TABLE schedules_new (
  city TEXT NOT NULL DEFAULT 'lviv',
  date TEXT NOT NULL,
  source_updated_at TEXT,
  fetched_at TEXT NOT NULL,
  groups_json TEXT NOT NULL,
  PRIMARY KEY (city, date)
);
INSERT INTO schedules_new (city, date, source_updated_at, fetched_at, groups_json)
SELECT 'lviv', date, source_updated_at, fetched_at, groups_json FROM schedules;
DROP TABLE schedules;
ALTER TABLE schedules_new RENAME TO schedules;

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
