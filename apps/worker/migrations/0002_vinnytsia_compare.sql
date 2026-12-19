-- Вінниця hours comparison job (docs/vinnytsia-compare-plan.md). Apply: docs/running.md.
CREATE TABLE IF NOT EXISTS vinnytsia_compare (
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,                 -- YYYY-MM-DD Kyiv, the day compared
  checked_at TEXT NOT NULL,          -- first run that saw this data
  last_seen_at TEXT NOT NULL,        -- latest run that saw the same data
  svitlobot_updated_at TEXT,         -- Svitlobot's source_updated_at
  svitlobot TEXT,                    -- ScheduleGroups JSON; NULL when the source failed
  svitlolive TEXT,                   -- ScheduleGroups JSON; NULL when failed or the day is missing
  matches TEXT NOT NULL,             -- per subqueue: same|rounding|differ|one_missing|none|error
  summary TEXT NOT NULL,             -- the worst of matches
  error TEXT
);
CREATE INDEX IF NOT EXISTS vinnytsia_compare_day ON vinnytsia_compare (day, id);
CREATE INDEX IF NOT EXISTS vinnytsia_compare_seen ON vinnytsia_compare (last_seen_at);
