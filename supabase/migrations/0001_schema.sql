-- ============================================================================
-- ATELIER E-Commerce — Migration 0001: Core Schema, Constraints & Triggers
-- All monetary amounts are stored strictly as integer paise (BIGINT).
-- Example: ₹1,499.00 = 149900
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('customer', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM (
    'pending_payment',
    'paid',
    'processing',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'payment_failed',
    'refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'created',
    'authorized',
    'captured',
    'failed',
    'cancelled',
    'refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.discount_type AS ENUM ('percent', 'fixed_paise');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.review_status AS ENUM ('published', 'hidden');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.inventory_reason AS ENUM (
    'order_reserve',
    'order_confirm',
    'order_release',
    'admin_adjust',
    'refund_restock'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.contact_status AS ENUM ('new', 'replied', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- Shared Utility Triggers
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. Profiles (extends auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  full_name   TEXT NOT NULL DEFAULT '',
  phone       TEXT,
  avatar_url  TEXT,
  role        public.user_role NOT NULL DEFAULT 'customer',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(lower(email));

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent client sessions (anon/authenticated) from setting or escalating role.
-- Allows auth trigger (postgres/supabase_auth_admin), SQL Editor, and service_role.
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_jwt_role TEXT;
BEGIN
  v_jwt_role := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  );

  IF v_jwt_role IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'customer';
    ELSIF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Forbidden: role cannot be changed by client requests'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_prevent_role_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- Auto-create profile row when a user signs up in auth.users.
-- Role is ALWAYS hardcoded to 'customer' (never trusted from user metadata).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    coalesce(NEW.email, ''),
    coalesce(NEW.raw_user_meta_data ->> 'full_name', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Addresses
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.addresses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label       TEXT NOT NULL DEFAULT 'Home' CHECK (char_length(label) BETWEEN 1 AND 40),
  full_name   TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 100),
  phone       TEXT NOT NULL CHECK (char_length(trim(phone)) BETWEEN 7 AND 20),
  line1       TEXT NOT NULL CHECK (char_length(trim(line1)) BETWEEN 3 AND 160),
  line2       TEXT CHECK (line2 IS NULL OR char_length(line2) <= 160),
  city        TEXT NOT NULL CHECK (char_length(trim(city)) BETWEEN 2 AND 80),
  state       TEXT NOT NULL CHECK (char_length(trim(state)) BETWEEN 2 AND 80),
  postal_code TEXT NOT NULL CHECK (char_length(trim(postal_code)) BETWEEN 4 AND 12),
  country     TEXT NOT NULL DEFAULT 'IN' CHECK (char_length(country) = 2),
  is_default  BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON public.addresses(user_id);

CREATE TRIGGER trg_addresses_updated_at
  BEFORE UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Guarantee at most one default address per user
CREATE OR REPLACE FUNCTION public.ensure_single_default_address()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE public.addresses
       SET is_default = false
     WHERE user_id = NEW.user_id
       AND id <> NEW.id
       AND is_default = true;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_addresses_single_default
  BEFORE INSERT OR UPDATE OF is_default ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.ensure_single_default_address();

-- ----------------------------------------------------------------------------
-- 3. Categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id            UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name                 TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  slug                 TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description          TEXT NOT NULL DEFAULT '',
  image_url            TEXT,
  cloudinary_public_id TEXT,
  sort_order           INT NOT NULL DEFAULT 0,
  is_active            BOOLEAN NOT NULL DEFAULT true,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_categories_active_sort ON public.categories(is_active, sort_order);

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Products & Variants & Product Images
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id           UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  sku                   TEXT NOT NULL UNIQUE,
  slug                  TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name                  TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 140),
  short_description     TEXT NOT NULL DEFAULT '',
  description           TEXT NOT NULL DEFAULT '',
  price_paise           BIGINT NOT NULL CHECK (price_paise >= 0),
  compare_at_price_paise BIGINT CHECK (compare_at_price_paise IS NULL OR compare_at_price_paise >= price_paise),
  tax_rate_bps          INT NOT NULL DEFAULT 1800 CHECK (tax_rate_bps BETWEEN 0 AND 5000),
  stock_qty             INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  reserved_qty          INT NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0 AND reserved_qty <= stock_qty),
  low_stock_threshold   INT NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  is_active             BOOLEAN NOT NULL DEFAULT true,
  is_featured           BOOLEAN NOT NULL DEFAULT false,
  is_hero_3d            BOOLEAN NOT NULL DEFAULT false,
  popularity_score      INT NOT NULL DEFAULT 0,
  avg_rating            NUMERIC(3,2) NOT NULL DEFAULT 0 CHECK (avg_rating BETWEEN 0 AND 5),
  review_count          INT NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  model_glb_url         TEXT,
  model_poster_url      TEXT,
  model_license_note    TEXT,
  model_config          JSONB NOT NULL DEFAULT '{}'::jsonb,
  specs                 JSONB NOT NULL DEFAULT '{}'::jsonb,
  seo_title             TEXT,
  seo_description       TEXT,
  search_tsv            TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(short_description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(sku, '')), 'D')
  ) STORED,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_products_category_active ON public.products(category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_products_price ON public.products(price_paise) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_popularity ON public.products(popularity_score DESC) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_created ON public.products(created_at DESC) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(is_featured) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_search_tsv ON public.products USING GIN(search_tsv);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.product_variants (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id            UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,
  sku                   TEXT NOT NULL UNIQUE,
  hex_color             TEXT CHECK (hex_color IS NULL OR hex_color ~ '^#[0-9A-Fa-f]{6}$'),
  material_variant_name TEXT,
  price_delta_paise     BIGINT NOT NULL DEFAULT 0,
  stock_qty             INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  reserved_qty          INT NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0 AND reserved_qty <= stock_qty),
  sort_order            INT NOT NULL DEFAULT 0,
  is_active             BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id, sort_order);

CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.product_images (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id           UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id           UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  cloudinary_public_id TEXT,
  url                  TEXT NOT NULL,
  alt_text             TEXT NOT NULL DEFAULT '',
  is_primary           BOOLEAN NOT NULL DEFAULT false,
  sort_order           INT NOT NULL DEFAULT 0,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id, sort_order);

-- ----------------------------------------------------------------------------
-- 5. Reviews (with automatic product rating recalculation)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id           UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id              UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating               SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title                TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  comment              TEXT NOT NULL CHECK (char_length(trim(comment)) BETWEEN 5 AND 2000),
  is_verified_purchase BOOLEAN NOT NULL DEFAULT false,
  status               public.review_status NOT NULL DEFAULT 'published',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON public.reviews(product_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON public.reviews(user_id);

CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.recalc_product_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_product_id UUID;
BEGIN
  v_product_id := COALESCE(NEW.product_id, OLD.product_id);

  UPDATE public.products p
     SET avg_rating   = coalesce(stats.avg_rating, 0),
         review_count = coalesce(stats.review_count, 0)
    FROM (
      SELECT
        round(avg(rating)::numeric, 2) AS avg_rating,
        count(*)::int AS review_count
      FROM public.reviews
      WHERE product_id = v_product_id
        AND status = 'published'
    ) stats
   WHERE p.id = v_product_id;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_reviews_recalc_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.recalc_product_rating();

-- ----------------------------------------------------------------------------
-- 6. Cart Items, Wishlist Items & Recently Viewed
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cart_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id  UUID REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity    INT NOT NULL CHECK (quantity BETWEEN 1 AND 25),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_unique_item
  ON public.cart_items (user_id, product_id, COALESCE(variant_id, '00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX IF NOT EXISTS idx_cart_items_user ON public.cart_items(user_id);

CREATE TRIGGER trg_cart_items_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlist_items_user ON public.wishlist_items(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.recently_viewed (
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  viewed_at   TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, product_id)
);

-- ----------------------------------------------------------------------------
-- 7. Coupons & Redemptions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coupons (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code             TEXT NOT NULL UNIQUE CHECK (code = upper(trim(code)) AND char_length(code) BETWEEN 3 AND 32),
  description      TEXT NOT NULL DEFAULT '',
  discount_type    public.discount_type NOT NULL,
  discount_value   BIGINT NOT NULL CHECK (discount_value > 0),
  min_order_paise  BIGINT NOT NULL DEFAULT 0 CHECK (min_order_paise >= 0),
  max_discount_paise BIGINT CHECK (max_discount_paise IS NULL OR max_discount_paise > 0),
  usage_limit      INT CHECK (usage_limit IS NULL OR usage_limit > 0),
  per_user_limit   INT NOT NULL DEFAULT 1 CHECK (per_user_limit > 0),
  used_count       INT NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  starts_at        TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  expires_at       TIMESTAMPTZ,
  is_active        BOOLEAN NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_coupon_percent_range CHECK (discount_type <> 'percent' OR discount_value <= 100),
  CONSTRAINT chk_coupon_usage_cap CHECK (usage_limit IS NULL OR used_count <= usage_limit)
);

CREATE INDEX IF NOT EXISTS idx_coupons_active_code ON public.coupons(code) WHERE is_active = true;

CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Orders, Order Items, Order Status History & Coupon Redemptions
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 1001 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS public.orders (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number              TEXT NOT NULL UNIQUE,
  user_id                   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status                    public.order_status NOT NULL DEFAULT 'pending_payment',
  payment_status            public.payment_status NOT NULL DEFAULT 'created',
  currency                  TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  subtotal_paise            BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise            BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  tax_paise                 BIGINT NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  shipping_paise            BIGINT NOT NULL DEFAULT 0 CHECK (shipping_paise >= 0),
  total_paise               BIGINT NOT NULL CHECK (total_paise >= 0),
  coupon_id                 UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code_snapshot      TEXT,
  shipping_address_snapshot JSONB NOT NULL,
  customer_email_snapshot   TEXT NOT NULL,
  razorpay_order_id         TEXT UNIQUE,
  razorpay_payment_id       TEXT UNIQUE,
  idempotency_key           TEXT UNIQUE,
  reservation_expires_at    TIMESTAMPTZ,
  tracking_carrier          TEXT,
  tracking_number           TEXT,
  estimated_delivery_at     TIMESTAMPTZ,
  notes                     TEXT,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_order_total_integrity CHECK (
    total_paise = GREATEST(0, subtotal_paise - discount_paise) + tax_paise + shipping_paise
  )
);

CREATE INDEX IF NOT EXISTS idx_orders_user_created ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_pending_expiry ON public.orders(reservation_expires_at)
  WHERE status = 'pending_payment';

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.order_items (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id              UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id            UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id            UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name_snapshot TEXT NOT NULL,
  variant_name_snapshot TEXT,
  sku_snapshot          TEXT NOT NULL,
  image_url_snapshot    TEXT,
  unit_price_paise      BIGINT NOT NULL CHECK (unit_price_paise >= 0),
  quantity              INT NOT NULL CHECK (quantity > 0),
  line_total_paise      BIGINT NOT NULL CHECK (line_total_paise = unit_price_paise * quantity),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status     public.order_status NOT NULL,
  note       TEXT NOT NULL DEFAULT '',
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history(order_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id   UUID NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  order_id    UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  discount_paise BIGINT NOT NULL CHECK (discount_paise >= 0),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (coupon_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_user ON public.coupon_redemptions(coupon_id, user_id);

-- ----------------------------------------------------------------------------
-- 9. Payments (Razorpay transactions + webhook idempotency ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id            UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  provider            TEXT NOT NULL DEFAULT 'razorpay',
  provider_order_id   TEXT NOT NULL,
  provider_payment_id TEXT UNIQUE,
  provider_event_id   TEXT UNIQUE,
  amount_paise        BIGINT NOT NULL CHECK (amount_paise >= 0),
  currency            TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status              public.payment_status NOT NULL DEFAULT 'created',
  signature_verified  BOOLEAN NOT NULL DEFAULT false,
  method              TEXT,
  error_code          TEXT,
  error_description   TEXT,
  raw_summary         JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_provider_order ON public.payments(provider_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_user ON public.payments(user_id);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. Inventory Audit Log & Contact Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  delta_qty  INT NOT NULL,
  reason     public.inventory_reason NOT NULL,
  order_id   UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  actor_id   UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  note       TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_product ON public.inventory_movements(product_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 100),
  email      TEXT NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject    TEXT NOT NULL CHECK (char_length(trim(subject)) BETWEEN 2 AND 140),
  message    TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 10 AND 3000),
  status     public.contact_status NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON public.contact_messages(status, created_at DESC);
