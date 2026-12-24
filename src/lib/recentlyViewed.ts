import { z } from 'zod';
import { requireSupabase } from '@/lib/supabase';

const RECENTLY_VIEWED_KEY = 'atelier-recently-viewed';
const MAX_RECENT_ITEMS = 8;

const uuidArraySchema = z.array(z.string().uuid());

export function readRecentlyViewedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    const parsed = uuidArraySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.slice(0, MAX_RECENT_ITEMS) : [];
  } catch {
    return [];
  }
}

export async function recordRecentlyViewed(
  productId: string,
  userId?: string,
): Promise<string[]> {
  const prev = readRecentlyViewedIds();
  const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, MAX_RECENT_ITEMS);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  if (userId) {
    try {
      const supabase = requireSupabase();
      await supabase.from('recently_viewed').upsert(
        {
          user_id: userId,
          product_id: productId,
          viewed_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,product_id' },
      );
    } catch {
      // Non-critical telemetry; local list still works
    }
  }

  return next;
}
