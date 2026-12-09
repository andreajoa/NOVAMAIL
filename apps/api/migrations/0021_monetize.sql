-- Phase 4: paid newsletters at 0% platform fee (Stripe Connect, direct charges on the creator's account).

-- The creator's Stripe account (full Stripe Dashboard; the creator pays Stripe's fees and owns refunds/disputes).
CREATE TABLE payout_accounts (
  account_id        TEXT PRIMARY KEY,
  stripe_account    TEXT NOT NULL UNIQUE,          -- acct_...
  country           TEXT,
  default_currency  TEXT,
  charges_enabled   INTEGER NOT NULL DEFAULT 0,
  payouts_enabled   INTEGER NOT NULL DEFAULT 0,
  details_submitted INTEGER NOT NULL DEFAULT 0,
  requirements      TEXT NOT NULL DEFAULT '[]',     -- JSON: currently_due fields
  portal_config     TEXT,                           -- bpc_... (customer portal on the creator's account)
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

-- Platform-level settings (e.g. the sealed signing secret of the Connect webhook endpoint).
CREATE TABLE platform_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Paid tiers of a newsletter website (prices live on the creator's Stripe account).
CREATE TABLE paid_tiers (
  id                TEXT PRIMARY KEY,               -- tier_...
  account_id        TEXT NOT NULL,
  publication_id    TEXT NOT NULL,
  name              TEXT NOT NULL,
  description       TEXT,
  benefits          TEXT NOT NULL DEFAULT '[]',     -- JSON array of strings
  currency          TEXT NOT NULL,                  -- brl | usd | eur ...
  monthly_cents     INTEGER,
  yearly_cents      INTEGER,
  trial_days        INTEGER NOT NULL DEFAULT 0,
  stripe_product    TEXT,
  stripe_price_month TEXT,
  stripe_price_year TEXT,
  status            TEXT NOT NULL DEFAULT 'active', -- active | archived
  position          INTEGER NOT NULL DEFAULT 0,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);
CREATE INDEX paid_tiers_pub ON paid_tiers(publication_id, status, position);

-- Readers' paid subscriptions (mirrored from Stripe webhooks; Stripe stays the source of truth).
CREATE TABLE paid_subscriptions (
  id                   TEXT PRIMARY KEY,            -- sub_... (creator's account)
  account_id           TEXT NOT NULL,
  publication_id       TEXT NOT NULL,
  tier_id              TEXT,
  email                TEXT NOT NULL,
  stripe_customer      TEXT,
  status               TEXT NOT NULL,               -- trialing | active | past_due | unpaid | canceled | incomplete | incomplete_expired | paused
  interval             TEXT,                        -- month | year
  amount_cents         INTEGER NOT NULL DEFAULT 0,  -- per interval, after discounts
  currency             TEXT,
  coupon               TEXT,
  trial_end            INTEGER,
  current_period_end   INTEGER,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  canceled_at          INTEGER,
  created_at           INTEGER NOT NULL,
  updated_at           INTEGER NOT NULL
);
CREATE INDEX paid_subs_pub_email ON paid_subscriptions(publication_id, email, status);
CREATE INDEX paid_subs_pub_status ON paid_subscriptions(publication_id, status, created_at);

-- Discount coupons (Stripe coupon + promotion code on the creator's account).
CREATE TABLE paid_coupons (
  id               TEXT PRIMARY KEY,                -- cpn_...
  account_id       TEXT NOT NULL,
  publication_id   TEXT NOT NULL,
  code             TEXT NOT NULL,
  percent_off      INTEGER,
  amount_off_cents INTEGER,
  currency         TEXT,
  duration         TEXT NOT NULL,                   -- once | repeating | forever
  duration_months  INTEGER,
  max_redemptions  INTEGER,
  expires_at       INTEGER,
  stripe_coupon    TEXT,
  stripe_promo     TEXT,
  active           INTEGER NOT NULL DEFAULT 1,
  created_at       INTEGER NOT NULL,
  UNIQUE (publication_id, code)
);

-- Who can read a post on the website: everyone, or paid subscribers only.
ALTER TABLE posts ADD COLUMN access TEXT NOT NULL DEFAULT 'free';   -- free | paid

-- Stripe webhook deliveries already processed (Stripe retries; handlers must run once).
CREATE TABLE stripe_events (
  id         TEXT PRIMARY KEY,                      -- evt_...
  created_at INTEGER NOT NULL
);
