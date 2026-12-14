-- Schedule alerts (docs/schedule-alerts-plan.md): alerts.lat/lon become nullable (a line with
-- no mapped building gets schedule pushes only), and schedule_sent is added.
-- SQLite cannot drop NOT NULL in place, so alerts is rebuilt with its rows. Safe on a database
-- created from the new schema.sql too. Apply: docs/running.md.
CREATE TABLE alerts_new (
  device_hash TEXT NOT NULL,
  line_id TEXT NOT NULL,
  lat REAL,
  lon REAL,
  subqueues TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TEXT NOT NULL,
  confirmed_at TEXT NOT NULL,
  PRIMARY KEY (device_hash, line_id)
);
INSERT INTO alerts_new (device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth,
  created_at, confirmed_at)
SELECT device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth, created_at,
  confirmed_at
FROM alerts;
DROP TABLE alerts;
ALTER TABLE alerts_new RENAME TO alerts;
CREATE INDEX IF NOT EXISTS alerts_position ON alerts (lat, lon);
CREATE INDEX IF NOT EXISTS alerts_endpoint ON alerts (endpoint);
CREATE INDEX IF NOT EXISTS alerts_confirmed ON alerts (confirmed_at);

CREATE TABLE IF NOT EXISTS schedule_sent (
  device_hash TEXT NOT NULL,
  kind TEXT NOT NULL,
  key TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  sent_count INTEGER NOT NULL,
  sent_at TEXT NOT NULL,
  prev_fingerprint TEXT,
  prev_count INTEGER,
  claim TEXT,
  PRIMARY KEY (device_hash, kind, key)
);
CREATE INDEX IF NOT EXISTS schedule_sent_time ON schedule_sent (sent_at);
