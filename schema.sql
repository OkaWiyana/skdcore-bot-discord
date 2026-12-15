CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE,
  category TEXT,
  question_type TEXT NOT NULL DEFAULT 'standard' CHECK (question_type IN ('standard', 'tkp')),
  question TEXT NOT NULL,
  question_image_url TEXT,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,
  option_e TEXT,
  score_a INTEGER NOT NULL DEFAULT 0,
  score_b INTEGER NOT NULL DEFAULT 0,
  score_c INTEGER NOT NULL DEFAULT 0,
  score_d INTEGER NOT NULL DEFAULT 0,
  score_e INTEGER NOT NULL DEFAULT 0,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E')),
  explanation TEXT NOT NULL,
  explanation_image_url TEXT,
  is_closed INTEGER NOT NULL DEFAULT 0 CHECK (is_closed IN (0, 1)),
  closes_at TEXT,
  publish_at TEXT,
  published_at TEXT,
  duration_hours INTEGER,
  mention_target TEXT NOT NULL DEFAULT 'none',
  mention_role_id TEXT,
  public_origin TEXT,
  channel_id TEXT,
  message_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  username TEXT,
  selected_option TEXT NOT NULL CHECK (selected_option IN ('A', 'B', 'C', 'D', 'E')),
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  points INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(question_id, user_id),
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_votes_question_id ON votes(question_id);
CREATE INDEX IF NOT EXISTS idx_votes_user_id ON votes(user_id);
CREATE INDEX IF NOT EXISTS idx_votes_created_at ON votes(created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_questions_slug ON questions(slug);
CREATE INDEX IF NOT EXISTS idx_questions_open_close ON questions(is_closed, closes_at);
CREATE INDEX IF NOT EXISTS idx_questions_scheduled_queue ON questions(published_at, publish_at);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  filename TEXT,
  data BLOB NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bot_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
