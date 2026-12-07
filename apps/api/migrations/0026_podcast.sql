-- Podcast (beehiiv parity, phase 6a): each newsletter website can host a podcast. Episodes are uploaded
-- to NovaMail (stored in parts) or point to an existing audio link; the site shows a player per episode,
-- a public RSS feed (Apple Podcasts, Spotify, YouTube Music, Amazon…) carries the free episodes, and every
-- paid subscriber gets a private feed with the paid ones. Downloads are counted once per listener per day.
CREATE TABLE podcasts (
  publication_id TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL,
  enabled        INTEGER NOT NULL DEFAULT 0,
  title          TEXT,
  author         TEXT,
  owner_email    TEXT,
  description    TEXT,
  cover_url      TEXT,
  cover_width    INTEGER,
  cover_height   INTEGER,
  category       TEXT NOT NULL DEFAULT 'Society & Culture',
  explicit       INTEGER NOT NULL DEFAULT 0,
  show_type      TEXT NOT NULL DEFAULT 'episodic',
  copyright      TEXT,
  guid           TEXT NOT NULL,
  links          TEXT NOT NULL DEFAULT '{}',
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);

CREATE TABLE episodes (
  id             TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL,
  publication_id TEXT NOT NULL,
  guid           TEXT NOT NULL,
  slug           TEXT NOT NULL,
  title          TEXT NOT NULL,
  summary        TEXT,
  notes          TEXT,
  cover_url      TEXT,
  audio_key      TEXT,
  audio_parts    INTEGER,
  audio_url      TEXT,
  audio_type     TEXT,
  audio_size     INTEGER,
  audio_name     TEXT,
  duration       INTEGER,
  season         INTEGER,
  number         INTEGER,
  episode_type   TEXT NOT NULL DEFAULT 'full',
  explicit       INTEGER NOT NULL DEFAULT 0,
  access         TEXT NOT NULL DEFAULT 'free',
  status         TEXT NOT NULL DEFAULT 'draft',
  published_at   INTEGER,
  downloads      INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL,
  UNIQUE (publication_id, slug)
);
CREATE INDEX episodes_pub_live ON episodes(publication_id, status, published_at);

-- An audio upload in progress: the browser sends the file in parts of up to 20 MB.
CREATE TABLE episode_uploads (
  id          TEXT PRIMARY KEY,
  episode_id  TEXT NOT NULL,
  account_id  TEXT NOT NULL,
  name        TEXT,
  type        TEXT NOT NULL,
  size        INTEGER NOT NULL,
  parts       INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX episode_uploads_episode ON episode_uploads(episode_id);
CREATE TABLE episode_upload_parts (
  upload_id TEXT NOT NULL,
  n         INTEGER NOT NULL,
  size      INTEGER NOT NULL,
  PRIMARY KEY (upload_id, n)
);

-- One row per listener (hashed IP + app) per episode per day, like the IAB podcast measurement rules.
CREATE TABLE episode_downloads (
  episode_id TEXT NOT NULL,
  day        TEXT NOT NULL,
  fp         TEXT NOT NULL,
  app        TEXT NOT NULL,
  country    TEXT,
  PRIMARY KEY (episode_id, day, fp)
);

-- Private feeds of paid subscribers (one per e-mail; resetting it gives a new link and kills the old one).
CREATE TABLE podcast_feeds (
  token          TEXT PRIMARY KEY,
  publication_id TEXT NOT NULL,
  email          TEXT NOT NULL,
  created_at     INTEGER NOT NULL,
  last_used_at   INTEGER,
  UNIQUE (publication_id, email)
);
