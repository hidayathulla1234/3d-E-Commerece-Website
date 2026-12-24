-- ============================================================================
-- ATELIER E-Commerce — Migration 0003: Atomic Stock, Coupon & Order RPCs
-- All privileged functions execute strictly via service_role (Netlify Functions)
-- and lock target rows (FOR UPDATE) to prevent race conditions.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Atomic single-item stock reduction (stock can NEVER go negative)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reduce_product_stock_atomic(
  p_product_id UUID,
  p_variant_id UUID,
  p_qty        INT,
  p_order_id   UUID DEFAULT NULL,
  p_reason     public.inventory_reason DEFAULT 'order_confirm',
  p_actor_id   UUID DEFAULT NULL,
  p_note       TEXT DEFAULT ''
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_remaining INT;
BEGIN
  IF p_qty IS NULL OR p_qty <= 0 THEN
    RAISE EXCEPTION 'Quantity must be greater than zero' USING ERRCODE = '22023';
  END IF;

  IF p_variant_id IS NOT NULL THEN
    UPDATE public.product_variants
       SET stock_qty = stock_qty - p_qty
     WHERE id = p_variant_id
       AND product_id = p_product_id
       AND is_active = true
       AND (stock_qty - reserved_qty) >= p_qty
    RETURNING stock_qty INTO v_remaining;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient variant stock for product % (variant %)', p_product_id, p_variant_id
        USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.products
       SET stock_qty = stock_qty - p_qty
     WHERE id = p_product_id
       AND is_active = true
       AND (stock_qty - reserved_qty) >= p_qty;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient stock for product %', p_product_id
        USING ERRCODE = 'P0001';
    END IF;
  ELSE
    UPDATE public.products
       SET stock_qty = stock_qty - p_qty
     WHERE id = p_product_id
       AND is_active = true
       AND (stock_qty - reserved_qty) >= p_qty
    RETURNING stock_qty INTO v_remaining;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient stock for product %', p_product_id
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  INSERT INTO public.inventory_movements (product_id, variant_id, delta_qty, reason, order_id, actor_id, note)
  VALUES (p_product_id, p_variant_id, -p_qty, p_reason, p_order_id, p_actor_id, coalesce(p_note, ''));

  RETURN v_remaining;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Atomic coupon redemption (enforces limits, dates, min order, per-user cap)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.redeem_coupon_atomic(
  p_code           TEXT,
  p_user_id        UUID,
  p_subtotal_paise BIGINT,
  p_order_id       UUID
)
RETURNS TABLE (
  coupon_id      UUID,
  coupon_code    TEXT,
  discount_paise BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon         public.coupons%ROWTYPE;
  v_user_uses      INT;
  v_discount_paise BIGINT;
  v_clean_code     TEXT;
BEGIN
  v_clean_code := upper(trim(coalesce(p_code, '')));

  IF v_clean_code = '' THEN
    RAISE EXCEPTION 'Coupon code is required' USING ERRCODE = '22023';
  END IF;

  SELECT *
    INTO v_coupon
    FROM public.coupons
   WHERE code = v_clean_code
   FOR UPDATE;

  IF NOT FOUND OR NOT v_coupon.is_active THEN
    RAISE EXCEPTION 'Coupon code is invalid or inactive' USING ERRCODE = 'P0002';
  END IF;

  IF v_coupon.starts_at > timezone('utc', now()) THEN
    RAISE EXCEPTION 'Coupon is not active yet' USING ERRCODE = 'P0002';
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < timezone('utc', now()) THEN
    RAISE EXCEPTION 'Coupon has expired' USING ERRCODE = 'P0002';
  END IF;

  IF p_subtotal_paise < v_coupon.min_order_paise THEN
    RAISE EXCEPTION 'Order subtotal does not meet coupon minimum' USING ERRCODE = 'P0002';
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RAISE EXCEPTION 'Coupon usage limit reached' USING ERRCODE = 'P0002';
  END IF;

  SELECT count(*)::int
    INTO v_user_uses
    FROM public.coupon_redemptions
   WHERE coupon_id = v_coupon.id
     AND user_id = p_user_id;

  IF v_user_uses >= v_coupon.per_user_limit THEN
    RAISE EXCEPTION 'You have already reached the usage limit for this coupon' USING ERRCODE = 'P0002';
  END IF;

  IF v_coupon.discount_type = 'percent' THEN
    v_discount_paise := (p_subtotal_paise * v_coupon.discount_value) / 100;
    IF v_coupon.max_discount_paise IS NOT NULL THEN
      v_discount_paise := LEAST(v_discount_paise, v_coupon.max_discount_paise);
    END IF;
  ELSE
    v_discount_paise := v_coupon.discount_value;
  END IF;

  v_discount_paise := LEAST(v_discount_paise, p_subtotal_paise);

  UPDATE public.coupons
     SET used_count = used_count + 1
   WHERE id = v_coupon.id
     AND (usage_limit IS NULL OR used_count < usage_limit);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Coupon usage limit reached' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.coupon_redemptions (coupon_id, user_id, order_id, discount_paise)
  VALUES (v_coupon.id, p_user_id, p_order_id, v_discount_paise);

  RETURN QUERY SELECT v_coupon.id, v_coupon.code, v_discount_paise;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. Atomic pending order creation with stock reservation (20-min TTL)
-- p_items JSONB format: [{ "product_id": uuid, "variant_id": uuid|null, "quantity": int }]
-- Computes ALL prices, taxes, shipping, and coupon discounts strictly from DB.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_pending_order_with_reservation(
  p_user_id                   UUID,
  p_shipping_address_snapshot JSONB,
  p_customer_email            TEXT,
  p_items                     JSONB,
  p_coupon_code               TEXT DEFAULT NULL,
  p_razorpay_order_id         TEXT DEFAULT NULL,
  p_idempotency_key           TEXT DEFAULT NULL,
  p_shipping_paise            BIGINT DEFAULT 0,
  p_ttl_minutes               INT DEFAULT 20
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing        public.orders%ROWTYPE;
  v_order           public.orders%ROWTYPE;
  v_order_number    TEXT;
  v_item            JSONB;
  v_product_id      UUID;
  v_variant_id      UUID;
  v_qty             INT;
  v_product         public.products%ROWTYPE;
  v_variant         public.product_variants%ROWTYPE;
  v_unit_price      BIGINT;
  v_line_total      BIGINT;
  v_subtotal        BIGINT := 0;
  v_tax             BIGINT := 0;
  v_discount        BIGINT := 0;
  v_coupon_id       UUID := NULL;
  v_coupon_snapshot TEXT := NULL;
  v_total           BIGINT;
  v_primary_img     TEXT;
  v_coupon_res      RECORD;
  v_line_items      JSONB := '[]'::jsonb;
BEGIN
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.orders WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN v_existing;
    END IF;
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item' USING ERRCODE = '22023';
  END IF;

  -- Lock and reserve every item in deterministic order to avoid deadlocks
  FOR v_item IN
    SELECT value
    FROM jsonb_array_elements(p_items)
    ORDER BY value ->> 'product_id', coalesce(value ->> 'variant_id', '')
  LOOP
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_variant_id := nullif(v_item ->> 'variant_id', '')::uuid;
    v_qty        := (v_item ->> 'quantity')::int;

    IF v_qty IS NULL OR v_qty <= 0 OR v_qty > 25 THEN
      RAISE EXCEPTION 'Invalid item quantity' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_product
      FROM public.products
     WHERE id = v_product_id AND is_active = true
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % is unavailable', v_product_id USING ERRCODE = 'P0001';
    END IF;

    v_unit_price := v_product.price_paise;

    IF v_variant_id IS NOT NULL THEN
      SELECT * INTO v_variant
        FROM public.product_variants
       WHERE id = v_variant_id AND product_id = v_product_id AND is_active = true
       FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Selected variant is unavailable' USING ERRCODE = 'P0001';
      END IF;

      IF (v_variant.stock_qty - v_variant.reserved_qty) < v_qty THEN
        RAISE EXCEPTION 'Insufficient stock for % (%)', v_product.name, v_variant.name
          USING ERRCODE = 'P0001';
      END IF;

      UPDATE public.product_variants
         SET reserved_qty = reserved_qty + v_qty
       WHERE id = v_variant_id;

      v_unit_price := GREATEST(0, v_unit_price + v_variant.price_delta_paise);
    ELSE
      IF (v_product.stock_qty - v_product.reserved_qty) < v_qty THEN
        RAISE EXCEPTION 'Insufficient stock for %', v_product.name USING ERRCODE = 'P0001';
      END IF;
    END IF;

    UPDATE public.products
       SET reserved_qty = reserved_qty + v_qty
     WHERE id = v_product_id;

    SELECT url INTO v_primary_img
      FROM public.product_images
     WHERE product_id = v_product_id
     ORDER BY is_primary DESC, sort_order ASC
     LIMIT 1;

    v_line_total := v_unit_price * v_qty;
    v_subtotal   := v_subtotal + v_line_total;
    v_tax        := v_tax + ((v_line_total * v_product.tax_rate_bps) / 10000);

    v_line_items := v_line_items || jsonb_build_object(
      'product_id', v_product_id,
      'variant_id', v_variant_id,
      'product_name', v_product.name,
      'variant_name', CASE WHEN v_variant_id IS NOT NULL THEN v_variant.name ELSE NULL END,
      'sku', CASE WHEN v_variant_id IS NOT NULL THEN v_variant.sku ELSE v_product.sku END,
      'image_url', v_primary_img,
      'unit_price_paise', v_unit_price,
      'quantity', v_qty,
      'line_total_paise', v_line_total
    );
  END LOOP;

  v_order_number := 'ATEL-' || to_char(timezone('utc', now()), 'YYYY') || '-' ||
                    lpad(nextval('public.order_number_seq')::text, 6, '0');

  -- Insert order shell first so coupon_redemptions can reference its ID
  INSERT INTO public.orders (
    order_number, user_id, status, payment_status, currency,
    subtotal_paise, discount_paise, tax_paise, shipping_paise, total_paise,
    shipping_address_snapshot, customer_email_snapshot,
    razorpay_order_id, idempotency_key, reservation_expires_at
  ) VALUES (
    v_order_number, p_user_id, 'pending_payment', 'created', 'INR',
    v_subtotal, 0, v_tax, GREATEST(0, p_shipping_paise),
    v_subtotal + v_tax + GREATEST(0, p_shipping_paise),
    p_shipping_address_snapshot, p_customer_email,
    p_razorpay_order_id, p_idempotency_key,
    timezone('utc', now()) + make_interval(mins => GREATEST(5, p_ttl_minutes))
  )
  RETURNING * INTO v_order;

  -- Optional atomic coupon redemption
  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon_res
      FROM public.redeem_coupon_atomic(p_coupon_code, p_user_id, v_subtotal, v_order.id);
    v_coupon_id       := v_coupon_res.coupon_id;
    v_coupon_snapshot := v_coupon_res.coupon_code;
    v_discount        := v_coupon_res.discount_paise;

    v_total := GREATEST(0, v_subtotal - v_discount) + v_tax + GREATEST(0, p_shipping_paise);

    UPDATE public.orders
       SET coupon_id            = v_coupon_id,
           coupon_code_snapshot = v_coupon_snapshot,
           discount_paise       = v_discount,
           total_paise          = v_total
     WHERE id = v_order.id
     RETURNING * INTO v_order;
  END IF;

  -- Insert order item snapshots + reserve movement logs
  FOR v_item IN SELECT value FROM jsonb_array_elements(v_line_items)
  LOOP
    INSERT INTO public.order_items (
      order_id, product_id, variant_id,
      product_name_snapshot, variant_name_snapshot, sku_snapshot, image_url_snapshot,
      unit_price_paise, quantity, line_total_paise
    ) VALUES (
      v_order.id,
      (v_item ->> 'product_id')::uuid,
      nullif(v_item ->> 'variant_id', '')::uuid,
      v_item ->> 'product_name',
      v_item ->> 'variant_name',
      v_item ->> 'sku',
      v_item ->> 'image_url',
      (v_item ->> 'unit_price_paise')::bigint,
      (v_item ->> 'quantity')::int,
      (v_item ->> 'line_total_paise')::bigint
    );

    INSERT INTO public.inventory_movements (product_id, variant_id, delta_qty, reason, order_id, actor_id, note)
    VALUES (
      (v_item ->> 'product_id')::uuid,
      nullif(v_item ->> 'variant_id', '')::uuid,
      -(v_item ->> 'quantity')::int,
      'order_reserve',
      v_order.id,
      p_user_id,
      'Reserved during checkout'
    );
  END LOOP;

  INSERT INTO public.order_status_history (order_id, status, note, changed_by)
  VALUES (v_order.id, 'pending_payment', 'Order created and stock reserved', p_user_id);

  IF p_razorpay_order_id IS NOT NULL THEN
    INSERT INTO public.payments (
      order_id, user_id, provider, provider_order_id, amount_paise, currency, status
    ) VALUES (
      v_order.id, p_user_id, 'razorpay', p_razorpay_order_id, v_order.total_paise, 'INR', 'created'
    );
  END IF;

  RETURN v_order;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Atomic idempotent payment confirmation (consumes reservation -> paid)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.confirm_paid_order_atomic(
  p_razorpay_order_id   TEXT,
  p_razorpay_payment_id TEXT,
  p_event_id            TEXT DEFAULT NULL,
  p_method              TEXT DEFAULT NULL,
  p_raw_summary         JSONB DEFAULT '{}'::jsonb
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item  public.order_items%ROWTYPE;
BEGIN
  -- Idempotency check on provider event id
  IF p_event_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.payments WHERE provider_event_id = p_event_id
  ) THEN
    SELECT * INTO v_order FROM public.orders WHERE razorpay_order_id = p_razorpay_order_id;
    RETURN v_order;
  END IF;

  SELECT * INTO v_order
    FROM public.orders
   WHERE razorpay_order_id = p_razorpay_order_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found for Razorpay order %', p_razorpay_order_id
      USING ERRCODE = 'P0002';
  END IF;

  -- Already processed? Return idempotently
  IF v_order.status <> 'pending_payment' THEN
    RETURN v_order;
  END IF;

  -- Deduct stock_qty & reserved_qty together safely
  FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id
  LOOP
    IF v_item.product_id IS NOT NULL THEN
      UPDATE public.products
         SET stock_qty    = GREATEST(0, stock_qty - v_item.quantity),
             reserved_qty = GREATEST(0, reserved_qty - v_item.quantity),
             popularity_score = popularity_score + v_item.quantity
       WHERE id = v_item.product_id;

      IF v_item.variant_id IS NOT NULL THEN
        UPDATE public.product_variants
           SET stock_qty    = GREATEST(0, stock_qty - v_item.quantity),
               reserved_qty = GREATEST(0, reserved_qty - v_item.quantity)
         WHERE id = v_item.variant_id;
      END IF;

      INSERT INTO public.inventory_movements (product_id, variant_id, delta_qty, reason, order_id, note)
      VALUES (v_item.product_id, v_item.variant_id, -v_item.quantity, 'order_confirm', v_order.id, 'Payment captured');
    END IF;
  END LOOP;

  UPDATE public.orders
     SET status                 = 'paid',
         payment_status         = 'captured',
         razorpay_payment_id    = p_razorpay_payment_id,
         reservation_expires_at = NULL
   WHERE id = v_order.id
   RETURNING * INTO v_order;

  UPDATE public.payments
     SET provider_payment_id = p_razorpay_payment_id,
         provider_event_id   = COALESCE(p_event_id, provider_event_id),
         status              = 'captured',
         signature_verified  = true,
         method              = COALESCE(p_method, method),
         raw_summary         = COALESCE(p_raw_summary, '{}'::jsonb),
         verified_at         = timezone('utc', now())
   WHERE id = (
     SELECT id
       FROM public.payments
      WHERE provider_order_id = p_razorpay_order_id
        AND provider_payment_id IS NULL
      ORDER BY created_at ASC
      LIMIT 1
   );

  IF NOT FOUND THEN
    INSERT INTO public.payments (
      order_id, user_id, provider, provider_order_id, provider_payment_id,
      provider_event_id, amount_paise, currency, status, signature_verified,
      method, raw_summary, verified_at
    ) VALUES (
      v_order.id, v_order.user_id, 'razorpay', p_razorpay_order_id, p_razorpay_payment_id,
      p_event_id, v_order.total_paise, 'INR', 'captured', true,
      p_method, coalesce(p_raw_summary, '{}'::jsonb), timezone('utc', now())
    )
    ON CONFLICT (provider_payment_id) DO NOTHING;
  END IF;

  INSERT INTO public.order_status_history (order_id, status, note)
  VALUES (v_order.id, 'paid', 'Razorpay payment verified and captured');

  -- Clear user's cart after confirmed payment
  DELETE FROM public.cart_items WHERE user_id = v_order.user_id;

  RETURN v_order;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Atomic reservation release (failed / cancelled / expired pending orders)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.release_order_reservation_atomic(
  p_order_id   UUID,
  p_new_status public.order_status DEFAULT 'cancelled',
  p_note       TEXT DEFAULT 'Reservation released'
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order      public.orders%ROWTYPE;
  v_item       public.order_items%ROWTYPE;
  v_redemption public.coupon_redemptions%ROWTYPE;
  v_pay_status public.payment_status;
BEGIN
  IF p_new_status NOT IN ('cancelled', 'payment_failed') THEN
    RAISE EXCEPTION 'Release status must be cancelled or payment_failed' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR v_order.status <> 'pending_payment' THEN
    RETURN v_order;
  END IF;

  FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id
  LOOP
    IF v_item.product_id IS NOT NULL THEN
      UPDATE public.products
         SET reserved_qty = GREATEST(0, reserved_qty - v_item.quantity)
       WHERE id = v_item.product_id;

      IF v_item.variant_id IS NOT NULL THEN
        UPDATE public.product_variants
           SET reserved_qty = GREATEST(0, reserved_qty - v_item.quantity)
         WHERE id = v_item.variant_id;
      END IF;

      INSERT INTO public.inventory_movements (product_id, variant_id, delta_qty, reason, order_id, note)
      VALUES (v_item.product_id, v_item.variant_id, v_item.quantity, 'order_release', v_order.id, coalesce(p_note, ''));
    END IF;
  END LOOP;

  -- Restore coupon usage count if redeemed on this unpaid order
  SELECT * INTO v_redemption FROM public.coupon_redemptions WHERE order_id = v_order.id;
  IF FOUND THEN
    DELETE FROM public.coupon_redemptions WHERE id = v_redemption.id;
    UPDATE public.coupons
       SET used_count = GREATEST(0, used_count - 1)
     WHERE id = v_redemption.coupon_id;
  END IF;

  v_pay_status := CASE WHEN p_new_status = 'payment_failed' THEN 'failed'::public.payment_status
                       ELSE 'cancelled'::public.payment_status END;

  UPDATE public.orders
     SET status                 = p_new_status,
         payment_status         = v_pay_status,
         reservation_expires_at = NULL
   WHERE id = v_order.id
   RETURNING * INTO v_order;

  UPDATE public.payments
     SET status = v_pay_status
   WHERE order_id = v_order.id
     AND status = 'created';

  INSERT INTO public.order_status_history (order_id, status, note)
  VALUES (v_order.id, p_new_status, coalesce(p_note, 'Reservation released'));

  RETURN v_order;
END;
$$;

-- Sweep expired pending reservations
CREATE OR REPLACE FUNCTION public.release_expired_reservations()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id    UUID;
  v_count INT := 0;
BEGIN
  FOR v_id IN
    SELECT id FROM public.orders
     WHERE status = 'pending_payment'
       AND reservation_expires_at IS NOT NULL
       AND reservation_expires_at < timezone('utc', now())
  LOOP
    PERFORM public.release_order_reservation_atomic(v_id, 'cancelled', 'Checkout reservation expired');
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. Admin inventory adjustment with audit log
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.adjust_inventory_atomic(
  p_product_id UUID,
  p_variant_id UUID,
  p_delta_qty  INT,
  p_actor_id   UUID,
  p_note       TEXT DEFAULT 'Admin stock adjustment'
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_qty INT;
BEGIN
  IF p_variant_id IS NOT NULL THEN
    UPDATE public.product_variants
       SET stock_qty = stock_qty + p_delta_qty
     WHERE id = p_variant_id
       AND product_id = p_product_id
       AND (stock_qty + p_delta_qty) >= reserved_qty
    RETURNING stock_qty INTO v_new_qty;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Adjustment would make available stock negative' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.products
       SET stock_qty = stock_qty + p_delta_qty
     WHERE id = p_product_id
       AND (stock_qty + p_delta_qty) >= reserved_qty;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Adjustment would make available product stock negative' USING ERRCODE = 'P0001';
    END IF;
  ELSE
    UPDATE public.products
       SET stock_qty = stock_qty + p_delta_qty
     WHERE id = p_product_id
       AND (stock_qty + p_delta_qty) >= reserved_qty
    RETURNING stock_qty INTO v_new_qty;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Adjustment would make available stock negative' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  INSERT INTO public.inventory_movements (product_id, variant_id, delta_qty, reason, actor_id, note)
  VALUES (p_product_id, p_variant_id, p_delta_qty, 'admin_adjust', p_actor_id, coalesce(p_note, ''));

  RETURN v_new_qty;
END;
$$;

-- ----------------------------------------------------------------------------
-- Lock down ALL privileged RPCs strictly to service_role (never public/anon)
-- ----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.reduce_product_stock_atomic(UUID, UUID, INT, UUID, public.inventory_reason, UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.redeem_coupon_atomic(TEXT, UUID, BIGINT, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_pending_order_with_reservation(UUID, JSONB, TEXT, JSONB, TEXT, TEXT, TEXT, BIGINT, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.confirm_paid_order_atomic(TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_order_reservation_atomic(UUID, public.order_status, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_expired_reservations() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_inventory_atomic(UUID, UUID, INT, UUID, TEXT) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.reduce_product_stock_atomic(UUID, UUID, INT, UUID, public.inventory_reason, UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.redeem_coupon_atomic(TEXT, UUID, BIGINT, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.create_pending_order_with_reservation(UUID, JSONB, TEXT, JSONB, TEXT, TEXT, TEXT, BIGINT, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.confirm_paid_order_atomic(TEXT, TEXT, TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_order_reservation_atomic(UUID, public.order_status, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_expired_reservations() TO service_role;
GRANT EXECUTE ON FUNCTION public.adjust_inventory_atomic(UUID, UUID, INT, UUID, TEXT) TO service_role;
