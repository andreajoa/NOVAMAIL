-- Paid newsletters move to the creator's own, regular Stripe account (no Stripe Connect): the creator pastes a
-- Stripe secret or restricted key, NovaMail creates a webhook endpoint on that account, and the money goes
-- straight to it (0% NovaMail fee). Several NovaMail accounts may use the same Stripe account, so
-- stripe_account is no longer unique (SQLite can't drop a constraint: rebuild the table).
CREATE TABLE payout_accounts_v2 (
  account_id        TEXT PRIMARY KEY,
  stripe_account    TEXT,                          -- acct_... of the creator's Stripe account (null if the key can't read it)
  country           TEXT,
  default_currency  TEXT,
  charges_enabled   INTEGER NOT NULL DEFAULT 0,
  payouts_enabled   INTEGER NOT NULL DEFAULT 0,
  details_submitted INTEGER NOT NULL DEFAULT 0,
  requirements      TEXT NOT NULL DEFAULT '[]',
  portal_config     TEXT,                          -- bpc_... (customer portal on the creator's account)
  secret_key        TEXT,                          -- sealed (AES-GCM) sk_/rk_ key
  key_hint          TEXT,                          -- e.g. rk_live_…a1b2 (shown in the dashboard)
  livemode          INTEGER NOT NULL DEFAULT 1,
  webhook_id        TEXT,                          -- we_... on the creator's account
  webhook_secret    TEXT,                          -- sealed whsec_...
  display_name      TEXT,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);
INSERT INTO payout_accounts_v2 (account_id, stripe_account, country, default_currency, charges_enabled, payouts_enabled, details_submitted, requirements, portal_config, created_at, updated_at)
  SELECT account_id, stripe_account, country, default_currency, charges_enabled, payouts_enabled, details_submitted, requirements, NULL, created_at, updated_at FROM payout_accounts;
DROP TABLE payout_accounts;
ALTER TABLE payout_accounts_v2 RENAME TO payout_accounts;
CREATE INDEX payout_accounts_stripe ON payout_accounts (stripe_account);

-- The platform-wide Connect webhook is gone.
DELETE FROM platform_settings WHERE key = 'connect_webhook';
