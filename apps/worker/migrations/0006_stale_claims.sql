-- Audit fix F4 (docs/audit-fixes-f3-f5-plan.md): each cron run looks for push claims held too long
-- (src/db/stale-claims.ts). These partial indexes hold only rows with a claim, so the look is cheap
-- and writing them costs almost nothing. schema.sql already has both.
CREATE INDEX IF NOT EXISTS alert_sent_claimed ON alert_sent (sent_at) WHERE claim IS NOT NULL;
CREATE INDEX IF NOT EXISTS schedule_sent_claimed ON schedule_sent (sent_at) WHERE claim IS NOT NULL;
