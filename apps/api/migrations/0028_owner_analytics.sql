-- Owner dashboard (/dashboard): first-party site analytics, sign-up attempts and checkout tracking.

CREATE TABLE site_events (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  ts        INTEGER NOT NULL,
  vid       TEXT NOT NULL,              -- first-party visitor id (cookie nm_vid)
  sid       TEXT,                       -- browser-tab session id
  kind      TEXT NOT NULL,              -- view | click | leave | code | signup | login | checkout | paid
  path      TEXT,
  ref       TEXT,                       -- referrer host
  utm_source TEXT, utm_medium TEXT, utm_campaign TEXT,
  label     TEXT,                       -- clicked text / e-mail for identity events
  href      TEXT,
  ms        INTEGER,                    -- time on page (leave)
  scroll    INTEGER,                    -- max scroll % (leave)
  city      TEXT, region TEXT, country TEXT,
  device    TEXT, browser TEXT, os TEXT, lang TEXT
);
CREATE INDEX site_events_ts ON site_events(ts);
CREATE INDEX site_events_vid ON site_events(vid, ts);
CREATE INDEX site_events_kind ON site_events(kind, ts);

CREATE TABLE visitor_links (
  vid        TEXT NOT NULL,
  email      TEXT NOT NULL,
  account_id TEXT,
  ts         INTEGER NOT NULL,
  PRIMARY KEY (vid, email)
);
CREATE INDEX visitor_links_email ON visitor_links(email);

CREATE TABLE signup_attempts (
  email        TEXT PRIMARY KEY,
  vid          TEXT,
  first_at     INTEGER NOT NULL,
  last_at      INTEGER NOT NULL,
  tries        INTEGER NOT NULL DEFAULT 1,
  city         TEXT, country TEXT, lang TEXT,
  completed_at INTEGER,
  reminder_at  INTEGER
);

CREATE TABLE checkouts (
  session_id  TEXT PRIMARY KEY,
  account_id  TEXT NOT NULL,
  email       TEXT,
  plan        TEXT NOT NULL,
  interval    TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open',   -- open | paid
  created_at  INTEGER NOT NULL,
  paid_at     INTEGER,
  recovery_at INTEGER
);
CREATE INDEX checkouts_status ON checkouts(status, created_at);
CREATE INDEX checkouts_account ON checkouts(account_id);

CREATE TABLE owner_login (
  key       TEXT PRIMARY KEY,
  tries     INTEGER NOT NULL,
  window_at INTEGER NOT NULL
);
