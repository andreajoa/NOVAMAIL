-- Phase 5b: Boosts (paid growth between newsletters, direct payment). A newsletter that wants to grow publishes an
-- offer (a price per new subscriber). Another newsletter (the partner) applies for a number of subscribers; once the
-- grower approves and pays up front on the PARTNER's own Stripe account (0% NovaMail fee), the partner recommends
-- the grower on its website, after its sign-up form and in its e-mails ({{boosts}}). Only new subscribers who confirm
-- by e-mail and are still subscribed 7 days later count; whatever isn't delivered by the deadline is refunded.

CREATE TABLE boost_offers (
  id              TEXT PRIMARY KEY,                -- bof_...
  account_id      TEXT NOT NULL,
  publication_id  TEXT NOT NULL UNIQUE,            -- the newsletter that wants to grow
  enabled         INTEGER NOT NULL DEFAULT 0,
  currency        TEXT NOT NULL,
  cpa_cents       INTEGER NOT NULL,                -- price per delivered subscriber
  max_per_partner INTEGER NOT NULL DEFAULT 500,    -- the most subscribers one partner can sell at a time
  pitch           TEXT,                            -- why partners' readers will like it (shown to partners)
  blurb           TEXT,                            -- one line shown to readers next to the recommendation
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);

CREATE TABLE boosts (
  id                    TEXT PRIMARY KEY,          -- bst_...
  offer_id              TEXT NOT NULL,
  grower_account_id     TEXT NOT NULL,
  grower_pub_id         TEXT NOT NULL,
  partner_account_id    TEXT NOT NULL,
  partner_pub_id        TEXT NOT NULL,
  currency              TEXT NOT NULL,
  cpa_cents             INTEGER NOT NULL,
  quantity              INTEGER NOT NULL,          -- subscribers bought
  amount_cents          INTEGER NOT NULL,          -- quantity × cpa_cents, paid up front
  status                TEXT NOT NULL,             -- applied | rejected | withdrawn | pending_payment | active | filled | completed | expired | canceled
  message               TEXT,                      -- the partner's note when applying
  reason                TEXT,                      -- why it was rejected / canceled
  rec_id                TEXT,                      -- the recommendation row that carries it
  rec_created           INTEGER NOT NULL DEFAULT 0,-- 1 = the boost created that row (removed when the boost ends)
  stripe_session        TEXT,
  stripe_payment_intent TEXT,
  activated_at          INTEGER,
  ends_at               INTEGER,                   -- deadline: what isn't delivered by then is refunded
  delivered             INTEGER NOT NULL DEFAULT 0,-- verified subscribers (confirmed, still subscribed after 7 days)
  pending               INTEGER NOT NULL DEFAULT 0,-- confirmed, still inside the 7-day check
  refunded_cents        INTEGER NOT NULL DEFAULT 0,
  closed_at             INTEGER,
  created_at            INTEGER NOT NULL,
  updated_at            INTEGER NOT NULL
);
CREATE INDEX boosts_grower ON boosts (grower_pub_id, status);
CREATE INDEX boosts_partner ON boosts (partner_pub_id, status);
CREATE INDEX boosts_status ON boosts (status, ends_at);
CREATE INDEX boosts_rec ON boosts (rec_id);
CREATE INDEX boosts_pi ON boosts (stripe_payment_intent);
