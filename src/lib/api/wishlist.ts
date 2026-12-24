import { z } from 'zod';
import { requireSupabase } from '@/lib/supabase';

export const GUEST_WISHLIST_KEY = 'atelier-guest-wishlist';
const uuidListSchema = z.array(z.string().uuid());

export function readGuestWishlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_WISHLIST_KEY);
    if (!raw) return [];
    const parsed = uuidListSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      window.localStorage.removeItem(GUEST_WISHLIST_KEY);
      return [];
    }
    return [...new Set(parsed.data)];
  } catch {
    return [];
  }
}

export function writeGuestWishlist(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // Ignore storage errors
  }
}

export function clearGuestWishlist(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GUEST_WISHLIST_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function fetchUserWishlistIds(userId: string): Promise<string[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('wishlist_items')
    .select('product_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => r.product_id);
}

export async function addUserWishlistItem(userId: string, productId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('wishlist_items')
    .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' });
  if (error) throw new Error(error.message);
}

export async function removeUserWishlistItem(userId: string, productId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('wishlist_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);
  if (error) throw new Error(error.message);
}

export async function mergeGuestWishlistIntoUser(userId: string): Promise<string[]> {
  const guestIds = readGuestWishlist();
  if (guestIds.length === 0) {
    return fetchUserWishlistIds(userId);
  }

  const supabase = requireSupabase();
  const { data: activeProducts, error: prodErr } = await supabase
    .from('products')
    .select('id')
    .in('id', guestIds)
    .eq('is_active', true);

  if (prodErr) throw new Error(prodErr.message);
  const validIds = (activeProducts ?? []).map((p) => p.id);

  if (validIds.length > 0) {
    const { error } = await supabase.from('wishlist_items').upsert(
      validIds.map((product_id) => ({ user_id: userId, product_id })),
      { onConflict: 'user_id,product_id' },
    );
    if (error) throw new Error(error.message);
  }

  clearGuestWishlist();
  return fetchUserWishlistIds(userId);
}
