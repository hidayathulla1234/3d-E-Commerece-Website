import { useQuery } from '@tanstack/react-query';
import { isSupabaseConfigured } from '@/lib/env';
import {
  fetchCategories,
  fetchCategoryBySlug,
  fetchCategoryProductCounts,
} from '@/lib/api/categories';

export const categoryKeys = {
  all: ['categories'] as const,
  counts: ['categories', 'counts'] as const,
  detail: (slug: string) => ['categories', 'detail', slug] as const,
};

export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: fetchCategories,
    enabled: isSupabaseConfigured,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCategoryBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: categoryKeys.detail(slug ?? ''),
    queryFn: () => fetchCategoryBySlug(slug!),
    enabled: isSupabaseConfigured && Boolean(slug),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCategoryProductCounts() {
  return useQuery({
    queryKey: categoryKeys.counts,
    queryFn: fetchCategoryProductCounts,
    enabled: isSupabaseConfigured,
    staleTime: 5 * 60 * 1000,
  });
}
