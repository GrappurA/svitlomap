-- ГАВ warnings read from a company's channel (docs/gav-warning-plan.md): one row per city.
CREATE TABLE IF NOT EXISTS city_alerts (
  city TEXT PRIMARY KEY,
  fetched_at TEXT NOT NULL,  -- ISO 8601 UTC, the last run that read the page
  state_json TEXT NOT NULL   -- GavState
);
