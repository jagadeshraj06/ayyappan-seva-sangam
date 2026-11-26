-- Sevai Sangam Iyyappan — Contribution Management Schema
-- Run this in the Supabase SQL Editor (or via supabase db push)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Contributors
CREATE TABLE IF NOT EXISTS contributors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT contributors_name_not_empty CHECK (length(trim(name)) > 0)
);

-- Normalized phone helper for duplicate detection (digits only)
CREATE OR REPLACE FUNCTION normalize_phone(p TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT NULLIF(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '');
$$;

-- Unique contributor by name + phone (case-insensitive name, normalized phone)
CREATE UNIQUE INDEX IF NOT EXISTS contributors_name_phone_unique
  ON contributors (lower(trim(name)), coalesce(normalize_phone(phone), ''));

CREATE INDEX IF NOT EXISTS contributors_name_trgm_idx
  ON contributors (lower(name));

CREATE INDEX IF NOT EXISTS contributors_phone_idx
  ON contributors (normalize_phone(phone));

-- Contributions
CREATE TABLE IF NOT EXISTS contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contributor_id UUID NOT NULL REFERENCES contributors(id) ON DELETE RESTRICT,
  contribution_type TEXT NOT NULL CHECK (contribution_type IN ('money', 'goods')),
  amount NUMERIC(14, 2) CHECK (amount IS NULL OR amount >= 0),
  contribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT contributions_money_requires_amount
    CHECK (
      (contribution_type = 'money' AND amount IS NOT NULL AND amount > 0)
      OR (contribution_type = 'goods')
    )
);

CREATE INDEX IF NOT EXISTS contributions_contributor_id_idx
  ON contributions (contributor_id);

CREATE INDEX IF NOT EXISTS contributions_date_idx
  ON contributions (contribution_date DESC);

CREATE INDEX IF NOT EXISTS contributions_type_idx
  ON contributions (contribution_type);

CREATE INDEX IF NOT EXISTS contributions_date_type_idx
  ON contributions (contribution_date, contribution_type);

-- Contribution Items (for goods)
CREATE TABLE IF NOT EXISTS contribution_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contribution_id UUID NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  quantity NUMERIC(14, 2),
  estimated_value NUMERIC(14, 2) CHECK (estimated_value IS NULL OR estimated_value >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT contribution_items_name_not_empty CHECK (length(trim(item_name)) > 0)
);

CREATE INDEX IF NOT EXISTS contribution_items_contribution_id_idx
  ON contribution_items (contribution_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS contributors_set_updated_at ON contributors;
CREATE TRIGGER contributors_set_updated_at
  BEFORE UPDATE ON contributors
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS contributions_set_updated_at ON contributions;
CREATE TRIGGER contributions_set_updated_at
  BEFORE UPDATE ON contributions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Goods contributions must have at least one item (enforced in app; optional DB trigger)
CREATE OR REPLACE FUNCTION enforce_goods_has_items()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  item_count INTEGER;
BEGIN
  IF NEW.contribution_type = 'goods' THEN
    SELECT count(*) INTO item_count
    FROM contribution_items
    WHERE contribution_id = NEW.id;
    -- Only check on UPDATE after items may exist; INSERT validated in app transaction
    IF TG_OP = 'UPDATE' AND item_count = 0 THEN
      RAISE EXCEPTION 'Goods contributions must have at least one item';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS contributions_enforce_goods_items ON contributions;
CREATE TRIGGER contributions_enforce_goods_items
  AFTER UPDATE ON contributions
  FOR EACH ROW EXECUTE FUNCTION enforce_goods_has_items();

-- RLS: lock down direct client access; app uses service role server-side
ALTER TABLE contributors ENABLE ROW LEVEL SECURITY;
ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE contribution_items ENABLE ROW LEVEL SECURITY;

-- No public policies — only service role (bypasses RLS) can access via Next.js server

COMMENT ON TABLE contributors IS 'People who make contributions to Sevai Sangam Iyyappan';
COMMENT ON TABLE contributions IS 'Money or goods contribution records';
COMMENT ON TABLE contribution_items IS 'Line items for goods contributions';
