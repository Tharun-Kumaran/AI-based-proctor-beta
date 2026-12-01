-- V25: Optional passkey setting, exam creator email/role tracking, and nullable warning risk column
ALTER TABLE exams ADD COLUMN IF NOT EXISTS require_passkey BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE exams ADD COLUMN IF NOT EXISTS created_by_email VARCHAR(255);
ALTER TABLE exams ADD COLUMN IF NOT EXISTS created_by_role VARCHAR(50);

-- Backfill creator email and role from admins table for existing exams
UPDATE exams e
SET created_by_email = a.email,
    created_by_role = a.role
FROM admins a
WHERE e.created_by = a.id
  AND (e.created_by_email IS NULL OR e.created_by_role IS NULL);

CREATE INDEX IF NOT EXISTS idx_exams_created_by_email ON exams (created_by_email);

-- Make warnings.risk_score_at_time nullable since risk rating has been removed
ALTER TABLE warnings ALTER COLUMN risk_score_at_time DROP NOT NULL;
ALTER TABLE warnings ALTER COLUMN risk_score_at_time SET DEFAULT 0;
