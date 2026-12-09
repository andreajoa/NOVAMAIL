-- Community (beehiiv parity, phase 6b): readers discuss posts and podcast episodes on the newsletter website.
-- Comments have one level of replies, likes and reports; the creator moderates, replies as the author and can
-- ban people. Readers sign in with the e-mail they subscribed with (no passwords).
CREATE TABLE community_settings (
  publication_id TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL,
  enabled        INTEGER NOT NULL DEFAULT 0,
  who            TEXT NOT NULL DEFAULT 'subscribers',
  moderation     TEXT NOT NULL DEFAULT 'first',
  notify_owner   INTEGER NOT NULL DEFAULT 1,
  blocked_words  TEXT NOT NULL DEFAULT '[]',
  guidelines     TEXT,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);

-- How a reader appears (name) and what they want (reply e-mails); banned people can't post.
CREATE TABLE community_members (
  publication_id TEXT NOT NULL,
  email          TEXT NOT NULL,
  name           TEXT,
  notify_replies INTEGER NOT NULL DEFAULT 1,
  approved       INTEGER NOT NULL DEFAULT 0,
  banned         INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL,
  PRIMARY KEY (publication_id, email)
);

CREATE TABLE comments (
  id             TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL,
  publication_id TEXT NOT NULL,
  target_type    TEXT NOT NULL,
  target_id      TEXT NOT NULL,
  parent_id      TEXT,
  email          TEXT,
  name           TEXT NOT NULL,
  body           TEXT NOT NULL,
  is_author      INTEGER NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'published',
  held_reason    TEXT,
  likes          INTEGER NOT NULL DEFAULT 0,
  reports        INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);
CREATE INDEX comments_target ON comments(target_type, target_id, status, created_at);
CREATE INDEX comments_pub ON comments(publication_id, status, created_at);
CREATE INDEX comments_parent ON comments(parent_id);

CREATE TABLE comment_likes (
  comment_id TEXT NOT NULL,
  email      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, email)
);

CREATE TABLE comment_reports (
  comment_id TEXT NOT NULL,
  email      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, email)
);
