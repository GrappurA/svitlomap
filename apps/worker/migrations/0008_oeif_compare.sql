-- Івано-Франківськ hours comparison (docs/frankivsk-official-hours-plan.md, step 2). Temporary: dropped
-- when the comparison ends. schema.sql already has it.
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
