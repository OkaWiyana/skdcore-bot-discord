ALTER TABLE questions ADD COLUMN publish_at TEXT;
ALTER TABLE questions ADD COLUMN published_at TEXT;
ALTER TABLE questions ADD COLUMN duration_hours INTEGER;
ALTER TABLE questions ADD COLUMN mention_target TEXT NOT NULL DEFAULT 'none';
ALTER TABLE questions ADD COLUMN mention_role_id TEXT;

UPDATE questions SET published_at = created_at WHERE published_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_questions_scheduled_queue ON questions(published_at, publish_at);
