-- Upgrade existing v1 database to v2 schema without losing existing questions and votes.
ALTER TABLE questions ADD COLUMN question_image_url TEXT;
ALTER TABLE questions ADD COLUMN explanation_image_url TEXT;
ALTER TABLE questions ADD COLUMN is_closed INTEGER NOT NULL DEFAULT 0 CHECK (is_closed IN (0, 1));
ALTER TABLE votes ADD COLUMN username TEXT;

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  filename TEXT,
  data BLOB NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
