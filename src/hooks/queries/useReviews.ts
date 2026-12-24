import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured } from '@/lib/env';
import {
  deleteProductReview,
  fetchProductReviews,
  upsertProductReview,
} from '@/lib/api/reviews';
import { productKeys } from './useProducts';

export const reviewKeys = {
  byProduct: (productId: string) => ['reviews', productId] as const,
};

export function useProductReviews(productId: string | undefined) {
  return useQuery({
    queryKey: reviewKeys.byProduct(productId ?? ''),
    queryFn: () => fetchProductReviews(productId!),
    enabled: isSupabaseConfigured && Boolean(productId),
    staleTime: 30 * 1000,
  });
}

export function useUpsertReview(productId: string | undefined, productSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      userId: string;
      rating: number;
      title: string;
      comment: string;
    }) => {
      if (!productId) throw new Error('Product is missing.');
      return upsertProductReview({
        productId,
        userId: input.userId,
        rating: input.rating,
        title: input.title,
        comment: input.comment,
      });
    },
    onSuccess: () => {
      if (productId) {
        void queryClient.invalidateQueries({ queryKey: reviewKeys.byProduct(productId) });
      }
      if (productSlug) {
        void queryClient.invalidateQueries({ queryKey: productKeys.detail(productSlug) });
      }
    },
  });
}

export function useDeleteReview(productId: string | undefined, productSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, userId }: { reviewId: string; userId: string }) =>
      deleteProductReview(reviewId, userId),
    onSuccess: () => {
      if (productId) {
        void queryClient.invalidateQueries({ queryKey: reviewKeys.byProduct(productId) });
      }
      if (productSlug) {
        void queryClient.invalidateQueries({ queryKey: productKeys.detail(productSlug) });
      }
    },
  });
}
