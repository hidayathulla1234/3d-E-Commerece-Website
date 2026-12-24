import { z } from 'zod';
import { getFallbackProductImage } from '@/data/productImages';
import { requireSupabase } from '@/lib/supabase';

export const GUEST_CART_STORAGE_KEY = 'atelier-guest-cart';
export const MAX_CART_ITEM_QTY = 25;

const guestCartItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().default(null),
  quantity: z.number().int().min(1).max(MAX_CART_ITEM_QTY),
  name: z.string().min(1).max(160),
  slug: z.string().min(1).max(160),
  variantName: z.string().max(120).nullable().default(null),
  imageUrl: z
    .string()
    .refine(
      (v) => v.startsWith('/') || /^https?:\/\//i.test(v),
      'Image URL must be relative or http(s)',
    )
    .nullable()
    .optional()
    .default(null),
  unitPricePaise: z.number().int().min(0),
  weightSlab: z.enum(['under_500g', '500g_1kg', '1kg_2kg']).optional().default('500g_1kg'),
});

export type CartItem = z.infer<typeof guestCartItemSchema>;

const guestCartArraySchema = z.array(guestCartItemSchema);

export function getCartLineKey(productId: string, variantId: string | null): string {
  return `${productId}::${variantId ?? 'default'}`;
}

export function clampCartQuantity(quantity: number): number {
  return Math.max(1, Math.min(MAX_CART_ITEM_QTY, Math.floor(quantity)));
}

export function readGuestCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsedJson: unknown = JSON.parse(raw);
    const parsed = guestCartArraySchema.safeParse(parsedJson);
    if (!parsed.success) {
      window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
      return [];
    }
    return parsed.data;
  } catch {
    return [];
  }
}

export function writeGuestCart(items: CartItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function clearGuestCart(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface RawCartRow {
  id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    price_paise: number;
    weight_slab: 'under_500g' | '500g_1kg' | '1kg_2kg';
    is_active: boolean;
    product_images: { url: string; is_primary: boolean; sort_order: number }[];
  } | null;
  variant: {
    id: string;
    name: string;
    price_delta_paise: number;
    is_active: boolean;
  } | null;
}

const CART_SELECT = `
  id,
  product_id,
  variant_id,
  quantity,
  product:products(
    id,
    name,
    slug,
    price_paise,
    weight_slab,
    is_active,
    product_images(url, is_primary, sort_order)
  ),
  variant:product_variants(
    id,
    name,
    price_delta_paise,
    is_active
  )
` as const;

export async function fetchUserCart(userId: string): Promise<CartItem[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('cart_items')
    .select(CART_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as RawCartRow[];
  const items: CartItem[] = [];

  for (const row of rows) {
    if (!row.product || !row.product.is_active) continue;
    if (row.variant_id && (!row.variant || !row.variant.is_active)) continue;

    const sortedImages = [...(row.product.product_images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    });

    const unitPricePaise = Math.max(
      0,
      row.product.price_paise + (row.variant?.price_delta_paise ?? 0),
    );

    items.push({
      productId: row.product_id,
      variantId: row.variant_id,
      quantity: clampCartQuantity(row.quantity),
      name: row.product.name,
      slug: row.product.slug,
      variantName: row.variant?.name ?? null,
      imageUrl: sortedImages[0]?.url ?? getFallbackProductImage(row.product.slug),
      unitPricePaise,
      weightSlab: row.product.weight_slab ?? '500g_1kg',
    });
  }

  return items;
}

/**
 * Adds/increments a single line item in the authenticated user's Supabase cart.
 * Uses explicit select + update/insert because the DB uniqueness constraint
 * uses an expression index (COALESCE(variant_id, zero_uuid)).
 */
export async function upsertUserCartItem(
  userId: string,
  productId: string,
  variantId: string | null,
  quantityDelta: number,
): Promise<void> {
  const supabase = requireSupabase();
  let matchQuery = supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('user_id', userId)
    .eq('product_id', productId);

  matchQuery =
    variantId === null
      ? matchQuery.is('variant_id', null)
      : matchQuery.eq('variant_id', variantId);

  const { data: existing, error: fetchError } = await matchQuery.maybeSingle();
  if (fetchError) throw new Error(fetchError.message);

  if (existing) {
    const nextQty = clampCartQuantity(existing.quantity + quantityDelta);
    const { error: updateError } = await supabase
      .from('cart_items')
      .update({ quantity: nextQty })
      .eq('id', existing.id)
      .eq('user_id', userId);
    if (updateError) throw new Error(updateError.message);
  } else {
    const { error: insertError } = await supabase.from('cart_items').insert({
      user_id: userId,
      product_id: productId,
      variant_id: variantId,
      quantity: clampCartQuantity(quantityDelta),
    });
    if (insertError) throw new Error(insertError.message);
  }
}

export async function updateUserCartQuantity(
  userId: string,
  productId: string,
  variantId: string | null,
  quantity: number,
): Promise<void> {
  const supabase = requireSupabase();
  let matchQuery = supabase
    .from('cart_items')
    .update({ quantity: clampCartQuantity(quantity) })
    .eq('user_id', userId)
    .eq('product_id', productId);

  matchQuery =
    variantId === null
      ? matchQuery.is('variant_id', null)
      : matchQuery.eq('variant_id', variantId);

  const { error } = await matchQuery;
  if (error) throw new Error(error.message);
}

export async function removeUserCartItem(
  userId: string,
  productId: string,
  variantId: string | null,
): Promise<void> {
  const supabase = requireSupabase();
  let matchQuery = supabase
    .from('cart_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);

  matchQuery =
    variantId === null
      ? matchQuery.is('variant_id', null)
      : matchQuery.eq('variant_id', variantId);

  const { error } = await matchQuery;
  if (error) throw new Error(error.message);
}

export async function clearUserCart(userId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('cart_items').delete().eq('user_id', userId);
  if (error) throw new Error(error.message);
}

/**
 * Merges guest localStorage cart items into the signed-in user's Supabase cart.
 * - Combines quantities for matching (product_id, variant_id), capped at MAX_CART_ITEM_QTY.
 * - Verifies referenced products/variants are still active via RLS reads.
 * - Clears guest localStorage once merge completes successfully.
 */
export async function mergeGuestCartIntoUserCart(userId: string): Promise<CartItem[]> {
  const guestItems = readGuestCart();
  if (guestItems.length === 0) {
    return fetchUserCart(userId);
  }

  const supabase = requireSupabase();

  const { data: existingRows, error: existingError } = await supabase
    .from('cart_items')
    .select('id, product_id, variant_id, quantity')
    .eq('user_id', userId);
  if (existingError) throw new Error(existingError.message);

  const existingByKey = new Map<string, { id: string; quantity: number }>();
  for (const row of existingRows ?? []) {
    existingByKey.set(getCartLineKey(row.product_id, row.variant_id), {
      id: row.id,
      quantity: row.quantity,
    });
  }

  const productIds = [...new Set(guestItems.map((i) => i.productId))];
  const { data: activeProducts, error: productsError } = await supabase
    .from('products')
    .select('id')
    .in('id', productIds)
    .eq('is_active', true);
  if (productsError) throw new Error(productsError.message);

  const activeProductIds = new Set((activeProducts ?? []).map((p) => p.id));

  const variantIds = [
    ...new Set(
      guestItems
        .map((i) => i.variantId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const activeVariants = new Map<string, string>();
  if (variantIds.length > 0) {
    const { data: variantRows, error: variantError } = await supabase
      .from('product_variants')
      .select('id, product_id')
      .in('id', variantIds)
      .eq('is_active', true);
    if (variantError) throw new Error(variantError.message);
    for (const v of variantRows ?? []) {
      activeVariants.set(v.id, v.product_id);
    }
  }

  // Collapse duplicate guest entries by line key before writing
  const mergedGuest = new Map<string, { productId: string; variantId: string | null; quantity: number }>();
  for (const item of guestItems) {
    if (!activeProductIds.has(item.productId)) continue;
    if (item.variantId && activeVariants.get(item.variantId) !== item.productId) continue;

    const key = getCartLineKey(item.productId, item.variantId);
    const prev = mergedGuest.get(key);
    mergedGuest.set(key, {
      productId: item.productId,
      variantId: item.variantId,
      quantity: clampCartQuantity((prev?.quantity ?? 0) + item.quantity),
    });
  }

  for (const [key, item] of mergedGuest.entries()) {
    const existing = existingByKey.get(key);
    if (existing) {
      const nextQty = clampCartQuantity(existing.quantity + item.quantity);
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: nextQty })
        .eq('id', existing.id)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from('cart_items').insert({
        user_id: userId,
        product_id: item.productId,
        variant_id: item.variantId,
        quantity: item.quantity,
      });
      if (error) throw new Error(error.message);
    }
  }

  clearGuestCart();
  return fetchUserCart(userId);
}
