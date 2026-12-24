import { requireSupabase } from '@/lib/supabase';
import type { Category } from '@/types/domain';

export async function fetchCategories(): Promise<Category[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function fetchCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function fetchCategoryProductCounts(): Promise<Record<string, number>> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('products')
    .select('category_id')
    .eq('is_active', true);

  if (error) throw new Error(error.message);
  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    counts[row.category_id] = (counts[row.category_id] ?? 0) + 1;
  }
  return counts;
}
