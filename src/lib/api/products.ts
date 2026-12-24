import { requireSupabase } from '@/lib/supabase';
import { MODEL_ASSET_LIST } from '@/data/models';
import type {
  PaginatedResult,
  ProductQueryParams,
  ProductWithDetails,
} from '@/types/domain';

const SELF_HOSTED_3D_SLUGS = MODEL_ASSET_LIST.map((m) => m.productSlug).join(',');

const PRODUCT_SELECT = `
  *,
  category:categories(id, name, slug),
  product_images(*),
  product_variants(*)
` as const;

export async function fetchProducts(
  params: ProductQueryParams = {},
): Promise<PaginatedResult<ProductWithDetails>> {
  const supabase = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, params.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('products')
    .select(PRODUCT_SELECT, { count: 'exact' })
    .eq('is_active', true);

  if (params.categorySlug) {
    const { data: cat, error: catError } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', params.categorySlug)
      .eq('is_active', true)
      .maybeSingle();
    if (catError) throw new Error(catError.message);
    if (!cat) {
      return { items: [], total: 0, page, pageSize, totalPages: 0 };
    }
    query = query.eq('category_id', cat.id);
  }

  if (params.search && params.search.trim() !== '') {
    query = query.textSearch('search_tsv', params.search.trim(), {
      type: 'websearch',
      config: 'english',
    });
  }

  if (typeof params.minPricePaise === 'number') {
    query = query.gte('price_paise', params.minPricePaise);
  }
  if (typeof params.maxPricePaise === 'number') {
    query = query.lte('price_paise', params.maxPricePaise);
  }
  if (params.inStockOnly) {
    query = query.gt('stock_qty', 0);
  }
  if (params.featuredOnly) {
    query = query.eq('is_featured', true);
  }
  if (params.only3D) {
    query = query.or(
      `model_glb_url.not.is.null,slug.in.(${SELF_HOSTED_3D_SLUGS})`,
    );
  }

  switch (params.sort) {
    case 'price_asc':
      query = query.order('price_paise', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('price_paise', { ascending: false });
      break;
    case 'popular':
      query = query.order('popularity_score', { ascending: false });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data ?? []) as unknown as ProductWithDetails[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function fetchProductBySlug(
  slug: string,
): Promise<ProductWithDetails | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as unknown as ProductWithDetails | null;
}

export async function fetchFeaturedProducts(limit = 8): Promise<ProductWithDetails[]> {
  const result = await fetchProducts({
    featuredOnly: true,
    sort: 'popular',
    pageSize: limit,
  });
  return result.items;
}

export async function searchProducts(
  query: string,
  pageSize = 24,
): Promise<PaginatedResult<ProductWithDetails>> {
  return fetchProducts({ search: query, sort: 'popular', pageSize });
}

export async function fetchRelatedProducts(
  categoryId: string,
  excludeProductId: string,
  limit = 4,
): Promise<ProductWithDetails[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('category_id', categoryId)
    .eq('is_active', true)
    .neq('id', excludeProductId)
    .order('popularity_score', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ProductWithDetails[];
}

export async function fetchProductsByIds(
  ids: string[],
): Promise<ProductWithDetails[]> {
  if (ids.length === 0) return [];
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .in('id', ids)
    .eq('is_active', true);

  if (error) throw new Error(error.message);
  const byId = new Map(
    ((data ?? []) as unknown as ProductWithDetails[]).map((p) => [p.id, p]),
  );
  return ids.map((id) => byId.get(id)).filter((p): p is ProductWithDetails => Boolean(p));
}
