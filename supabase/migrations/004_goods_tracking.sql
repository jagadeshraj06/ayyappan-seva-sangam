-- Goods quantity targets & contribution line-item links

CREATE TABLE IF NOT EXISTS goods_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  target_quantity NUMERIC(14, 2) NOT NULL CHECK (target_quantity > 0),
  unit TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT goods_items_name_not_empty CHECK (length(trim(name)) > 0),
  CONSTRAINT goods_items_unit_not_empty CHECK (length(trim(unit)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS goods_items_name_unique
  ON goods_items (lower(trim(name)));

CREATE INDEX IF NOT EXISTS goods_items_name_idx ON goods_items (name);

ALTER TABLE contribution_items
  ADD COLUMN IF NOT EXISTS goods_item_id UUID REFERENCES goods_items(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS unit TEXT;

CREATE INDEX IF NOT EXISTS contribution_items_goods_item_id_idx
  ON contribution_items (goods_item_id);

DROP TRIGGER IF EXISTS goods_items_set_updated_at ON goods_items;
CREATE TRIGGER goods_items_set_updated_at
  BEFORE UPDATE ON goods_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE goods_items ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE goods_items IS 'Catalog of goods with target quantities for seva campaigns';
COMMENT ON COLUMN contribution_items.goods_item_id IS 'Optional link to goods_items catalog for quantity tracking';