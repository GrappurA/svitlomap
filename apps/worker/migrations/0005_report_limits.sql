-- Audit fixes F1 (docs/audit-fixes-plan.md): every report try is counted, and house lookups read
-- fewer rows. For a database made from schema.sql before this file; schema.sql already has both.
-- Building the index writes about 35,000 rows: do not run it on the day of an address import.
-- The old index houses_position stays; migration 0006 (not written yet) drops it before the
-- next address import, which could not afford two indexes.
CREATE TABLE IF NOT EXISTS rate_tries (
  key TEXT NOT NULL,
  hour TEXT NOT NULL,
  tries INTEGER NOT NULL,
  PRIMARY KEY (key, hour)
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS houses_strip
  ON houses (CAST(lon * 1000 AS INTEGER), lat, lon, subqueue);
