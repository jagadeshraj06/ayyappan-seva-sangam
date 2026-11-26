-- Payment status for contributions: pending | paid
ALTER TABLE contributions
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'paid'
  CHECK (status IN ('pending', 'paid'));

CREATE INDEX IF NOT EXISTS contributions_status_idx
  ON contributions (status);

COMMENT ON COLUMN contributions.status IS 'Pending = not yet received; Paid = received';
