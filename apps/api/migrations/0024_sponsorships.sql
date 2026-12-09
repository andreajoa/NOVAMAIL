-- Phase 5a: sponsorships (ad network with direct payment). Advertisers book a placement in a newsletter from its
-- media kit page and pay up front on the creator's own Stripe account (0% NovaMail fee). The creator approves or
-- rejects (rejection refunds automatically); the ad goes into the next campaign sent to the newsletter's list.

CREATE TABLE sponsor_settings (
  publication_id  TEXT PRIMARY KEY,
  account_id      TEXT NOT NULL,
  enabled         INTEGER NOT NULL DEFAULT 0,
  currency        TEXT NOT NULL,
  top_cents       INTEGER,                         -- price of the top placement (null = not sold)
  bottom_cents    INTEGER,                         -- price of the bottom placement (null = not sold)
  category        TEXT,                            -- e.g. finance, marketing, health
  audience        TEXT,                            -- who reads it (shown to advertisers)
  guidelines      TEXT,                            -- what ads are accepted
  min_days_ahead  INTEGER NOT NULL DEFAULT 3,
  stats           TEXT,                            -- JSON cache: subscribers, open rate, sends (refreshed every 6 h)
  stats_at        INTEGER,
  updated_at      INTEGER NOT NULL
);

CREATE TABLE ad_bookings (
  id                    TEXT PRIMARY KEY,          -- ad_...
  account_id            TEXT NOT NULL,
  publication_id        TEXT NOT NULL,
  slot                  TEXT NOT NULL,             -- top | bottom
  run_date              TEXT NOT NULL,             -- YYYY-MM-DD: the first day it may go out
  price_cents           INTEGER NOT NULL,
  currency              TEXT NOT NULL,
  advertiser_name       TEXT NOT NULL,
  advertiser_email      TEXT NOT NULL,
  headline              TEXT NOT NULL,
  body                  TEXT NOT NULL,
  cta                   TEXT NOT NULL,
  link_url              TEXT NOT NULL,
  image_url             TEXT,
  status                TEXT NOT NULL DEFAULT 'pending_payment', -- pending_payment | pending_review | approved | delivered | rejected | refunded | expired
  reason                TEXT,                      -- why it was rejected / refunded
  stripe_session        TEXT UNIQUE,
  stripe_payment_intent TEXT,
  broadcast_id          TEXT,
  delivered_at          INTEGER,
  report_sent_at        INTEGER,
  created_at            INTEGER NOT NULL,
  updated_at            INTEGER NOT NULL
);
CREATE INDEX ad_bookings_pub ON ad_bookings (publication_id, status, slot, run_date);
CREATE INDEX ad_bookings_status ON ad_bookings (status, updated_at);
CREATE INDEX ad_bookings_pi ON ad_bookings (stripe_payment_intent);

-- Unique clicks on an ad (one per recipient; bots and link previews are not counted).
CREATE TABLE ad_clicks (
  booking_id TEXT NOT NULL,
  rid        TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (booking_id, rid)
);

-- Which bookings a campaign carries: JSON {"top": "ad_…" | "", "bottom": …}; NULL = not decided yet.
ALTER TABLE broadcasts ADD COLUMN sponsors TEXT;
