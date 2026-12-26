-- Outages by address from the power company (docs/vinnytsia-outages-plan.md): one row per city.
CREATE TABLE IF NOT EXISTS city_outages (
  city TEXT PRIMARY KEY,
  fetched_at TEXT NOT NULL,      -- ISO 8601 UTC, the last run that read every list
  source_hash TEXT NOT NULL,     -- of the rows read: the same rows are not matched again
  notices_json TEXT NOT NULL     -- OutageNotice[]
);
