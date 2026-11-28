-- Add unpredictable public slug so /q/<slug> cannot be enumerated sequentially.
ALTER TABLE questions ADD COLUMN slug TEXT;
UPDATE questions SET slug = lower(hex(randomblob(10))) WHERE slug IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_questions_slug ON questions(slug);
