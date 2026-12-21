-- Drops the old house index (docs/audit-fixes-plan.md). Lookups use houses_strip since 0005, and
-- two indexes would push an address import over the free plan's daily writes.
DROP INDEX IF EXISTS houses_position;
