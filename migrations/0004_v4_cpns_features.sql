-- Add TKP 1-5 scoring, auto-close deadline, public_origin for cron recap, and vote points.
ALTER TABLE questions ADD COLUMN question_type TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE questions ADD COLUMN score_a INTEGER NOT NULL DEFAULT 0;
ALTER TABLE questions ADD COLUMN score_b INTEGER NOT NULL DEFAULT 0;
ALTER TABLE questions ADD COLUMN score_c INTEGER NOT NULL DEFAULT 0;
ALTER TABLE questions ADD COLUMN score_d INTEGER NOT NULL DEFAULT 0;
ALTER TABLE questions ADD COLUMN score_e INTEGER NOT NULL DEFAULT 0;
ALTER TABLE questions ADD COLUMN closes_at TEXT;
ALTER TABLE questions ADD COLUMN public_origin TEXT;

ALTER TABLE votes ADD COLUMN points INTEGER NOT NULL DEFAULT 0;
UPDATE votes SET points = CASE WHEN is_correct = 1 THEN 5 ELSE 0 END;

CREATE INDEX IF NOT EXISTS idx_votes_user_id ON votes(user_id);
CREATE INDEX IF NOT EXISTS idx_votes_created_at ON votes(created_at);
CREATE INDEX IF NOT EXISTS idx_questions_open_close ON questions(is_closed, closes_at);
