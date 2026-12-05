-- Newsletter website (beehiiv parity, phase 2): each publication is a public site with an archive of
-- web posts (every campaign can become a web page), custom pages, a link-in-bio page, RSS and sitemap.
-- Served at novaemail.online/n/<slug> or on the customer's own domain (Cloudflare for SaaS).
CREATE TABLE publications (
  id            TEXT PRIMARY KEY,
  account_id    TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  tagline       TEXT,
  description   TEXT,
  language      TEXT NOT NULL DEFAULT 'en',
  logo_url      TEXT,
  cover_url     TEXT,
  accent        TEXT NOT NULL DEFAULT '#18181b',
  audience_id   TEXT NOT NULL,
  form_id       TEXT,
  links         TEXT NOT NULL DEFAULT '[]',
  socials       TEXT NOT NULL DEFAULT '{}',
  custom_domain TEXT UNIQUE,
  domain_status TEXT,
  domain_ref    TEXT,
  domain_error  TEXT,
  status        TEXT NOT NULL DEFAULT 'active',
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX publications_account ON publications(account_id);

CREATE TABLE posts (
  id              TEXT PRIMARY KEY,
  account_id      TEXT NOT NULL,
  publication_id  TEXT NOT NULL,
  kind            TEXT NOT NULL DEFAULT 'post',
  slug            TEXT NOT NULL,
  title           TEXT NOT NULL,
  subtitle        TEXT,
  cover_url       TEXT,
  html            TEXT NOT NULL,
  text            TEXT,
  broadcast_id    TEXT,
  status          TEXT NOT NULL DEFAULT 'draft',
  seo_title       TEXT,
  seo_description TEXT,
  views           INTEGER NOT NULL DEFAULT 0,
  published_at    INTEGER,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL,
  UNIQUE (publication_id, kind, slug)
);
CREATE INDEX posts_pub_live ON posts(publication_id, kind, status, published_at);
CREATE INDEX posts_broadcast ON posts(broadcast_id);

-- Campaigns can be published to a newsletter website when they are sent.
ALTER TABLE broadcasts ADD COLUMN web_publication_id TEXT;
