-- Purchase & Payment Tracker schema
-- Run this in the Supabase SQL Editor after 001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_name TEXT NOT NULL,
  vendor_name TEXT NOT NULL,
  total_amount NUMERIC(14, 2) NOT NULL CHECK (total_amount > 0),
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  notes TEXT,
  bill_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT purchases_item_name_not_empty CHECK (length(trim(item_name)) > 0),
  CONSTRAINT purchases_vendor_name_not_empty CHECK (length(trim(vendor_name)) > 0)
);

CREATE INDEX IF NOT EXISTS purchases_purchase_date_idx
  ON purchases (purchase_date DESC);

CREATE INDEX IF NOT EXISTS purchases_due_date_idx
  ON purchases (due_date);

CREATE INDEX IF NOT EXISTS purchases_item_name_idx
  ON purchases (lower(item_name));

CREATE INDEX IF NOT EXISTS purchases_vendor_name_idx
  ON purchases (lower(vendor_name));

CREATE TABLE IF NOT EXISTS purchase_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('cash', 'upi', 'bank_transfer', 'other')
  ),
  notes TEXT,
  receipt_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS purchase_payments_purchase_id_idx
  ON purchase_payments (purchase_id);

CREATE INDEX IF NOT EXISTS purchase_payments_payment_date_idx
  ON purchase_payments (payment_date DESC);

-- updated_at trigger (reuses set_updated_at from 001 if present)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS purchases_set_updated_at ON purchases;
CREATE TRIGGER purchases_set_updated_at
  BEFORE UPDATE ON purchases
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_payments ENABLE ROW LEVEL SECURITY;

-- Private receipts bucket (service role bypasses storage RLS)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'purchase-receipts',
  'purchase-receipts',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

COMMENT ON TABLE purchases IS 'Items or services purchased for Sevai Sangam Iyyappan';
COMMENT ON TABLE purchase_payments IS 'Payment installments linked to purchases';
