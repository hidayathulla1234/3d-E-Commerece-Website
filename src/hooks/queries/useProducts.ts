import { useQuery } from '@tanstack/react-query';
import { isSupabaseConfigured } from '@/lib/env';
import {
  fetchFeaturedProducts,
  fetchProductBySlug,
  fetchProducts,
  fetchProductsByIds,
  fetchRelatedProducts,
  searchProducts,
} from '@/lib/api/products';
import type { ProductQueryParams } from '@/types/domain';

export const productKeys = {
  all: ['products'] as const,
  list: (params: ProductQueryParams) => ['products', 'list', params] as const,
  featured: (limit: number) => ['products', 'featured', limit] as const,
  detail: (slug: string) => ['products', 'detail', slug] as const,
  related: (categoryId: string, excludeId: string) =>
    ['products', 'related', categoryId, excludeId] as const,
  byIds: (ids: string[]) => ['products', 'byIds', ids] as const,
  search: (query: string) => ['products', 'search', query] as const,
};

export function useProducts(params: ProductQueryParams = {}) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => fetchProducts(params),
    enabled: isSupabaseConfigured,
    staleTime: 60 * 1000,
  });
}

export function useFeaturedProducts(limit = 8) {
  return useQuery({
    queryKey: productKeys.featured(limit),
    queryFn: () => fetchFeaturedProducts(limit),
    enabled: isSupabaseConfigured,
    staleTime: 2 * 60 * 1000,
  });
}

export function useProductBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: productKeys.detail(slug ?? ''),
    queryFn: () => fetchProductBySlug(slug!),
    enabled: isSupabaseConfigured && Boolean(slug),
    staleTime: 60 * 1000,
  });
}

export function useSearchProducts(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: productKeys.search(trimmed),
    queryFn: () => searchProducts(trimmed),
    enabled: isSupabaseConfigured && trimmed.length > 0,
    staleTime: 30 * 1000,
  });
}

export function useRelatedProducts(
  categoryId: string | undefined,
  excludeProductId: string | undefined,
  limit = 4,
) {
  return useQuery({
    queryKey: productKeys.related(categoryId ?? '', excludeProductId ?? ''),
    queryFn: () => fetchRelatedProducts(categoryId!, excludeProductId!, limit),
    enabled: isSupabaseConfigured && Boolean(categoryId && excludeProductId),
    staleTime: 60 * 1000,
  });
}

export function useProductsByIds(ids: string[]) {
  return useQuery({
    queryKey: productKeys.byIds(ids),
    queryFn: () => fetchProductsByIds(ids),
    enabled: isSupabaseConfigured && ids.length > 0,
    staleTime: 60 * 1000,
  });
}
