-- The single table JobTrack needs. "IF NOT EXISTS" makes this script safe to
-- run every time the server starts: it only creates the table the first time.
CREATE TABLE IF NOT EXISTS applications (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  company        TEXT    NOT NULL,
  role           TEXT    NOT NULL,
  location       TEXT,
  job_link       TEXT,
  date_applied   TEXT,                -- stored as 'YYYY-MM-DD' so text sorting = date sorting
  status         TEXT    NOT NULL DEFAULT 'Applied'
                 CHECK (status IN ('Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected')),
  salary_min     INTEGER CHECK (salary_min IS NULL OR salary_min >= 0),
  salary_max     INTEGER CHECK (salary_max IS NULL OR salary_max >= 0),
  contact_name   TEXT,
  notes          TEXT,
  follow_up_date TEXT,                -- 'YYYY-MM-DD'
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Indexes speed up the columns we filter and sort on most often.
CREATE INDEX IF NOT EXISTS idx_applications_status       ON applications (status);
CREATE INDEX IF NOT EXISTS idx_applications_date_applied ON applications (date_applied);
CREATE INDEX IF NOT EXISTS idx_applications_follow_up    ON applications (follow_up_date);
