-- Drops the Вінниця hours comparison table (docs/vinnytsia-compare-plan.md, «Decision 2026-12-19»).
DROP INDEX IF EXISTS vinnytsia_compare_seen;
DROP INDEX IF EXISTS vinnytsia_compare_day;
DROP TABLE IF EXISTS vinnytsia_compare;
