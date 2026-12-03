-- ActiveCampaign parity: dynamic segment broadcasts, tag exclusions, rich funnel triggers.
ALTER TABLE broadcasts ADD COLUMN segment_id TEXT;
ALTER TABLE broadcasts ADD COLUMN exclude_tags TEXT;
ALTER TABLE broadcasts ADD COLUMN segment_synced_at INTEGER;
ALTER TABLE funnels ADD COLUMN trigger_ref TEXT;
CREATE INDEX funnels_account_trigger ON funnels(account_id, trigger, status);
CREATE INDEX activities_account_type ON activities(account_id, type, created_at);
