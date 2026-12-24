import { z } from 'zod';
import { requireSupabase } from '@/lib/supabase';
import type { Review } from '@/types/domain';

export const reviewInputSchema = z.object({
  rating: z.number().int().min(1, 'Select a rating from 1 to 5').max(5),
  title: z.string().trim().max(120, 'Title must be 120 characters or less').optional().default(''),
  comment: z
    .string()
    .trim()
    .min(5, 'Share at least 5 characters')
    .max(2000, 'Review must be 2000 characters or less'),
});

export type ReviewInputValues = z.infer<typeof reviewInputSchema>;

export async function fetchProductReviews(productId: string): Promise<Review[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

export async function upsertProductReview(input: {
  productId: string;
  userId: string;
  rating: number;
  title: string;
  comment: string;
}): Promise<Review> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('reviews')
    .upsert(
      {
        product_id: input.productId,
        user_id: input.userId,
        rating: input.rating,
        title: input.title,
        comment: input.comment,
        is_verified_purchase: false,
        status: 'published',
      },
      { onConflict: 'product_id,user_id' },
    )
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteProductReview(reviewId: string, userId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', reviewId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}
