-- Growth tools (beehiiv parity, phase 3): referral program with rewards, recommendations between
-- newsletters, and polls/surveys that work inside campaigns and on the web.

-- One referral program per newsletter website. Milestones: [{count, name, description, image_url, kind, value}]
-- kind = link (download/secret page) | code (promo code) | manual (owner delivers; marked done in the dashboard).
CREATE TABLE referral_programs (
  publication_id TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL,
  enabled        INTEGER NOT NULL DEFAULT 0,
  milestones     TEXT NOT NULL DEFAULT '[]',
  from_addr      TEXT,                       -- verified sender for reward e-mails and the double opt-in
  notify_each    INTEGER NOT NULL DEFAULT 1, -- e-mail the referrer on every confirmed referral
  updated_at     INTEGER NOT NULL
);

-- Each subscriber's personal code (created on demand, e.g. when a campaign uses {{referral_url}}).
CREATE TABLE referral_codes (
  code           TEXT PRIMARY KEY,
  publication_id TEXT NOT NULL,
  account_id     TEXT NOT NULL,
  email          TEXT NOT NULL,
  created_at     INTEGER NOT NULL,
  UNIQUE (publication_id, email)
);

-- A referral only counts after the friend confirms the e-mail (double opt-in) and while they stay subscribed.
CREATE TABLE referrals (
  publication_id TEXT NOT NULL,
  account_id     TEXT NOT NULL,
  referrer_email TEXT NOT NULL,
  referred_email TEXT NOT NULL,
  status         TEXT NOT NULL,              -- confirmed | rejected
  reason         TEXT,                       -- why it did not count (self, already_subscribed, not_confirmed)
  created_at     INTEGER NOT NULL,
  PRIMARY KEY (publication_id, referred_email)
);
CREATE INDEX referrals_referrer ON referrals(publication_id, referrer_email, status);

CREATE TABLE referral_rewards (
  publication_id TEXT NOT NULL,
  account_id     TEXT NOT NULL,
  email          TEXT NOT NULL,
  milestone      INTEGER NOT NULL,           -- the milestone's referral count
  name           TEXT NOT NULL,
  kind           TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'sent', -- sent | pending (manual, waiting for the owner) | fulfilled
  created_at     INTEGER NOT NULL,
  fulfilled_at   INTEGER,
  PRIMARY KEY (publication_id, email, milestone)
);
CREATE INDEX referral_rewards_pub ON referral_rewards(publication_id, status, created_at);

-- Newsletter A recommends newsletter B: shown on A's website and right after someone subscribes to A.
CREATE TABLE recommendations (
  id             TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL,
  publication_id TEXT NOT NULL,
  recommended_id TEXT NOT NULL,
  blurb          TEXT,
  position       INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  UNIQUE (publication_id, recommended_id)
);
CREATE INDEX recommendations_target ON recommendations(recommended_id);

CREATE TABLE recommendation_signups (
  recommendation_id TEXT NOT NULL,
  email             TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'pending', -- pending (confirmation e-mail sent) | confirmed
  created_at        INTEGER NOT NULL,
  confirmed_at      INTEGER,
  PRIMARY KEY (recommendation_id, email)
);

-- Polls (one question) and surveys (several). Questions: [{id, type: choice|text, label, options, required}].
CREATE TABLE polls (
  id             TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL,
  publication_id TEXT,
  title          TEXT NOT NULL,
  questions      TEXT NOT NULL,
  thank_you      TEXT,
  tag_voters     INTEGER NOT NULL DEFAULT 1,
  show_results   INTEGER NOT NULL DEFAULT 1,
  status         TEXT NOT NULL DEFAULT 'open', -- open | closed
  responses      INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);
CREATE INDEX polls_account ON polls(account_id, created_at);

CREATE TABLE poll_responses (
  poll_id    TEXT NOT NULL,
  voter      TEXT NOT NULL,                  -- subscriber e-mail (campaign link) or "web:<hash>" (public page)
  email      TEXT,
  answers    TEXT NOT NULL,                  -- {question_id: option index | text}
  source     TEXT,                           -- broadcast id or "web"
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (poll_id, voter)
);
