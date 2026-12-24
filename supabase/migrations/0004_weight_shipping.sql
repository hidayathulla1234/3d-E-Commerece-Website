-- ============================================================================
-- ATELIER E-Commerce — Migration 0004: Weight-Based Shipping & Threshold Config
-- Non-destructive additive migration (preserves all existing data & users).
-- ============================================================================

-- 1. Add weight_slab column to products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS weight_slab TEXT NOT NULL DEFAULT '500g_1kg';

DO $$ BEGIN
  ALTER TABLE public.products
    ADD CONSTRAINT chk_products_weight_slab
    CHECK (weight_slab IN ('under_500g', '500g_1kg', '1kg_2kg'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_products_weight_slab ON public.products(weight_slab);

-- 2. Shipping rates table (admin-editable per weight slab + free delivery threshold)
CREATE TABLE IF NOT EXISTS public.shipping_rates (
  slab             TEXT PRIMARY KEY CHECK (slab IN ('under_500g', '500g_1kg', '1kg_2kg')),
  label            TEXT NOT NULL,
  rate_paise       BIGINT NOT NULL CHECK (rate_paise >= 0),
  free_above_paise BIGINT CHECK (free_above_paise IS NULL OR free_above_paise >= 0),
  sort_order       INT NOT NULL DEFAULT 0,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_shipping_rates_updated_at ON public.shipping_rates;
CREATE TRIGGER trg_shipping_rates_updated_at
  BEFORE UPDATE ON public.shipping_rates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.shipping_rates ENABLE ROW LEVEL SECURITY;

-- Public read so Product Details, Cart, and Checkout can display live estimates
DROP POLICY IF EXISTS "shipping_rates_select_all" ON public.shipping_rates;
CREATE POLICY "shipping_rates_select_all"
  ON public.shipping_rates FOR SELECT
  TO anon, authenticated
  USING (true);

-- Only admins may insert/update/delete shipping rates
DROP POLICY IF EXISTS "shipping_rates_admin_all" ON public.shipping_rates;
CREATE POLICY "shipping_rates_admin_all"
  ON public.shipping_rates FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Default Indian marketplace shipping slabs (idempotent; preserves admin edits)
INSERT INTO public.shipping_rates (slab, label, rate_paise, free_above_paise, sort_order) VALUES
  ('under_500g', 'Under 500g', 4900, 149900, 1),
  ('500g_1kg', '500g – 1kg', 7900, 149900, 2),
  ('1kg_2kg', '1kg – 2kg', 11900, 149900, 3)
ON CONFLICT (slab) DO NOTHING;
