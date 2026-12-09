-- Phase 4b: digital products (one-time payment, delivered by e-mail with a private download link) and tips.
-- Charged on the creator's own Stripe account, like paid subscriptions: 0% NovaMail fee.

CREATE TABLE digital_products (
  id             TEXT PRIMARY KEY,                -- dp_...
  account_id     TEXT NOT NULL,
  publication_id TEXT NOT NULL,
  name           TEXT NOT NULL,
  description    TEXT,
  image_url      TEXT,
  currency       TEXT NOT NULL,
  price_cents    INTEGER NOT NULL,
  delivery       TEXT NOT NULL DEFAULT 'file',    -- file | link
  link_url       TEXT,                            -- delivery = link (Drive, Notion, course…)
  file_key       TEXT,                            -- delivery = file: private key in the MEDIA store (never public)
  file_name      TEXT,
  file_type      TEXT,
  file_size      INTEGER,
  stripe_product TEXT,
  stripe_price   TEXT,
  status         TEXT NOT NULL DEFAULT 'active',  -- active | archived
  position       INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);
CREATE INDEX digital_products_pub ON digital_products (publication_id, status, position);

-- "Buy me a coffee" on the newsletter website.
CREATE TABLE tip_settings (
  publication_id TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL,
  enabled        INTEGER NOT NULL DEFAULT 0,
  currency       TEXT NOT NULL,
  amounts        TEXT NOT NULL DEFAULT '[]',      -- JSON: preset amounts in cents
  message        TEXT,                            -- shown on the tip page
  updated_at     INTEGER NOT NULL
);

-- Every one-time payment (product sale or tip), mirrored from Stripe Checkout.
CREATE TABLE one_time_payments (
  id                    TEXT PRIMARY KEY,         -- pay_...
  account_id            TEXT NOT NULL,
  publication_id        TEXT NOT NULL,
  kind                  TEXT NOT NULL,            -- product | tip
  product_id            TEXT,
  email                 TEXT NOT NULL,
  name                  TEXT,
  amount_cents          INTEGER NOT NULL,
  currency              TEXT NOT NULL,
  stripe_session        TEXT NOT NULL UNIQUE,
  stripe_payment_intent TEXT,
  status                TEXT NOT NULL DEFAULT 'paid', -- paid | refunded
  downloads             INTEGER NOT NULL DEFAULT 0,
  created_at            INTEGER NOT NULL,
  updated_at            INTEGER NOT NULL
);
CREATE INDEX one_time_payments_pub ON one_time_payments (publication_id, created_at);
CREATE INDEX one_time_payments_pi ON one_time_payments (stripe_payment_intent);
