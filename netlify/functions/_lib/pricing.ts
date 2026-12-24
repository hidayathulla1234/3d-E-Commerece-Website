import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../../src/types/database';

export type WeightSlab = 'under_500g' | '500g_1kg' | '1kg_2kg';

export interface RequestedLineItem {
  productId: string;
  variantId: string | null;
  quantity: number;
}

export interface NormalizedOrderItem {
  product_id: string;
  variant_id: string | null;
  quantity: number;
  name: string;
  variantName: string | null;
  unitPricePaise: number;
  lineTotalPaise: number;
  taxPaise: number;
}

export interface ServerPricingPreview {
  items: NormalizedOrderItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  shippingPaise: number;
  totalPaise: number;
  appliedCoupon: {
    id: string;
    code: string;
    description: string;
  } | null;
}

export class PricingError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(message: string, status = 400, code = 'PRICING_ERROR') {
    super(message);
    this.name = 'PricingError';
    this.status = status;
    this.code = code;
  }
}

export function collapseRequestedItems(items: RequestedLineItem[]): RequestedLineItem[] {
  const byKey = new Map<string, RequestedLineItem>();
  for (const item of items) {
    const key = `${item.productId}::${item.variantId ?? 'default'}`;
    const existing = byKey.get(key);
    if (existing) {
      const nextQty = existing.quantity + item.quantity;
      if (nextQty > 25) {
        throw new PricingError('Maximum 25 units per item allowed.', 400, 'MAX_QTY_EXCEEDED');
      }
      existing.quantity = nextQty;
    } else {
      byKey.set(key, { ...item });
    }
  }
  return [...byKey.values()];
}

export async function computeServerOrderPreview(params: {
  supabaseAdmin: SupabaseClient<Database>;
  items: RequestedLineItem[];
  couponCode?: string | null;
  userId?: string | null;
}): Promise<ServerPricingPreview> {
  const { supabaseAdmin, couponCode, userId } = params;
  const collapsed = collapseRequestedItems(params.items);

  if (collapsed.length === 0) {
    throw new PricingError('Your bag is empty.', 400, 'EMPTY_CART');
  }

  const productIds = [...new Set(collapsed.map((i) => i.productId))];
  const { data: products, error: prodErr } = await supabaseAdmin
    .from('products')
    .select('id, name, price_paise, tax_rate_bps, stock_qty, reserved_qty, is_active, weight_slab')
    .in('id', productIds);

  if (prodErr) throw new PricingError('Unable to verify product catalog.', 500, 'DB_ERROR');

  const productMap = new Map((products ?? []).map((p) => [p.id, p]));

  const variantIds = [
    ...new Set(collapsed.map((i) => i.variantId).filter((v): v is string => Boolean(v))),
  ];
  const variantMap = new Map<
    string,
    {
      id: string;
      product_id: string;
      name: string;
      price_delta_paise: number;
      stock_qty: number;
      reserved_qty: number;
      is_active: boolean;
    }
  >();

  if (variantIds.length > 0) {
    const { data: variants, error: varErr } = await supabaseAdmin
      .from('product_variants')
      .select('id, product_id, name, price_delta_paise, stock_qty, reserved_qty, is_active')
      .in('id', variantIds);

    if (varErr) throw new PricingError('Unable to verify product variants.', 500, 'DB_ERROR');
    for (const v of variants ?? []) {
      variantMap.set(v.id, v);
    }
  }

  const normalizedItems: NormalizedOrderItem[] = [];
  let subtotalPaise = 0;

  for (const line of collapsed) {
    const product = productMap.get(line.productId);
    if (!product || !product.is_active) {
      throw new PricingError('One or more items are no longer available.', 409, 'PRODUCT_UNAVAILABLE');
    }

    let unitPricePaise = product.price_paise;
    let variantName: string | null = null;

    if (line.variantId) {
      const variant = variantMap.get(line.variantId);
      if (!variant || !variant.is_active || variant.product_id !== product.id) {
        throw new PricingError(
          `Selected finish for ${product.name} is unavailable.`,
          409,
          'VARIANT_UNAVAILABLE',
        );
      }
      const availableVariant = variant.stock_qty - variant.reserved_qty;
      if (availableVariant < line.quantity) {
        throw new PricingError(
          `Only ${Math.max(0, availableVariant)} left for ${product.name} (${variant.name}).`,
          409,
          'INSUFFICIENT_STOCK',
        );
      }
      unitPricePaise = Math.max(0, unitPricePaise + variant.price_delta_paise);
      variantName = variant.name;
    } else {
      const availableProduct = product.stock_qty - product.reserved_qty;
      if (availableProduct < line.quantity) {
        throw new PricingError(
          `Only ${Math.max(0, availableProduct)} left for ${product.name}.`,
          409,
          'INSUFFICIENT_STOCK',
        );
      }
    }

    const lineTotalPaise = unitPricePaise * line.quantity;
    const lineTaxPaise = Math.floor((lineTotalPaise * 500) / 10000);

    subtotalPaise += lineTotalPaise;

    normalizedItems.push({
      product_id: product.id,
      variant_id: line.variantId,
      quantity: line.quantity,
      name: product.name,
      variantName,
      unitPricePaise,
      lineTotalPaise,
      taxPaise: lineTaxPaise,
    });
  }

  let discountPaise = 0;
  let appliedCoupon: ServerPricingPreview['appliedCoupon'] = null;
  const cleanCode = couponCode?.trim().toUpperCase() || '';

  if (cleanCode) {
    const { data: coupon, error: couponErr } = await supabaseAdmin
      .from('coupons')
      .select('*')
      .eq('code', cleanCode)
      .maybeSingle();

    if (couponErr) throw new PricingError('Unable to validate coupon.', 500, 'DB_ERROR');
    if (!coupon || !coupon.is_active) {
      throw new PricingError('Coupon code is invalid or inactive.', 400, 'INVALID_COUPON');
    }

    const now = Date.now();
    if (new Date(coupon.starts_at).getTime() > now) {
      throw new PricingError('Coupon is not active yet.', 400, 'COUPON_NOT_STARTED');
    }
    if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
      throw new PricingError('Coupon has expired.', 400, 'COUPON_EXPIRED');
    }
    if (subtotalPaise < coupon.min_order_paise) {
      throw new PricingError(
        `Minimum order of ₹${Math.ceil(coupon.min_order_paise / 100).toLocaleString('en-IN')} required for ${coupon.code}.`,
        400,
        'COUPON_MIN_NOT_MET',
      );
    }
    if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
      throw new PricingError('Coupon usage limit reached.', 400, 'COUPON_EXHAUSTED');
    }

    if (userId) {
      const { count, error: redErr } = await supabaseAdmin
        .from('coupon_redemptions')
        .select('id', { count: 'exact', head: true })
        .eq('coupon_id', coupon.id)
        .eq('user_id', userId);

      if (redErr) throw new PricingError('Unable to check coupon eligibility.', 500, 'DB_ERROR');
      if ((count ?? 0) >= coupon.per_user_limit) {
        throw new PricingError(
          'You have already reached the usage limit for this coupon.',
          400,
          'COUPON_USER_LIMIT',
        );
      }
    }

    if (coupon.discount_type === 'percent') {
      discountPaise = Math.floor((subtotalPaise * coupon.discount_value) / 100);
      if (coupon.max_discount_paise !== null) {
        discountPaise = Math.min(discountPaise, coupon.max_discount_paise);
      }
    } else {
      discountPaise = coupon.discount_value;
    }

    discountPaise = Math.min(discountPaise, subtotalPaise);
    appliedCoupon = {
      id: coupon.id,
      code: coupon.code,
      description: coupon.description,
    };
  }

  const discountedSubtotal = Math.max(0, subtotalPaise - discountPaise);

  // 5% estimated tax and ₹0 shipping — strictly calculated on the server
  const taxPaise = Math.floor((discountedSubtotal * 500) / 10000);
  const shippingPaise = 0;
  const totalPaise = discountedSubtotal + taxPaise + shippingPaise;

  return {
    items: normalizedItems,
    subtotalPaise,
    discountPaise,
    taxPaise,
    shippingPaise,
    totalPaise,
    appliedCoupon,
  };
}
