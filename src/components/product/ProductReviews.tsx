import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { reviewInputSchema } from '@/lib/api/reviews';
import {
  useDeleteReview,
  useProductReviews,
  useUpsertReview,
} from '@/hooks/queries/useReviews';
import { formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface ProductReviewsProps {
  productId: string;
  productSlug: string;
  avgRating: number;
  reviewCount: number;
}

export function ProductReviews({
  productId,
  productSlug,
  avgRating,
  reviewCount,
}: ProductReviewsProps) {
  const { user, isConfigured } = useAuth();
  const reviewsQuery = useProductReviews(productId);
  const upsertMutation = useUpsertReview(productId, productSlug);
  const deleteMutation = useDeleteReview(productId, productSlug);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setServerError(null);
    setSavedNotice(false);

    const parsed = reviewInputSchema.safeParse({ rating, title, comment });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? 'form');
        if (!next[key]) next[key] = issue.message;
      });
      setFieldErrors(next);
      return;
    }

    setFieldErrors({});
    try {
      await upsertMutation.mutateAsync({
        userId: user.id,
        rating: parsed.data.rating,
        title: parsed.data.title,
        comment: parsed.data.comment,
      });
      setTitle('');
      setComment('');
      setSavedNotice(true);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to submit review.');
    }
  };

  return (
    <section className="space-y-8 border-t border-border pt-14" aria-labelledby="reviews-heading">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            Community Feedback
          </p>
          <h2
            id="reviews-heading"
            className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground"
          >
            Reviews &amp; Ratings
          </h2>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-2.5 shadow-card">
          <div className="flex items-center gap-1 text-amber-400">
            <Star className="h-4 w-4 fill-current" />
            <span className="text-base font-semibold tabular-nums text-foreground">
              {reviewCount > 0 ? Number(avgRating).toFixed(1) : 'New'}
            </span>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
          </span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Composer */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
            <h3 className="text-base font-semibold tracking-[-0.02em] text-foreground">
              Write a review
            </h3>
            {!user || !isConfigured ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-muted-foreground">
                  Sign in to share your experience with this object.
                </p>
                <Button asChild variant="outline" size="sm">
                  <Link to="/login">Sign in to review</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
                {serverError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-danger/30 bg-danger-subtle px-3.5 py-2.5 text-xs text-danger"
                  >
                    {serverError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label>Rating</Label>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        aria-label={`Rate ${value} out of 5`}
                        aria-pressed={rating === value}
                        className="rounded-lg p-1.5 transition-transform hover:scale-110"
                      >
                        <Star
                          className={cn(
                            'h-5 w-5',
                            value <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-border-strong',
                          )}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rev-title">Headline (optional)</Label>
                  <Input
                    id="rev-title"
                    placeholder="Balanced proportions and quiet finish"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  {fieldErrors.title && (
                    <p className="text-xs text-danger">{fieldErrors.title}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rev-comment">Review</Label>
                  <Textarea
                    id="rev-comment"
                    rows={4}
                    placeholder="Share build quality, finish, or studio fit..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.comment)}
                  />
                  {fieldErrors.comment && (
                    <p className="text-xs text-danger">{fieldErrors.comment}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" disabled={upsertMutation.isPending}>
                    {upsertMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Publish Review
                  </Button>
                  {savedNotice && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Review published
                    </span>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Published Reviews List */}
        <div className="lg:col-span-7 space-y-4">
          {reviewsQuery.isLoading ? (
            <div className="flex items-center justify-center rounded-2xl border border-border bg-surface p-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : reviewsQuery.data && reviewsQuery.data.length > 0 ? (
            reviewsQuery.data.map((rev) => {
              const isOwn = user?.id === rev.user_id;
              return (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              'h-3.5 w-3.5',
                              i < rev.rating ? 'fill-current' : 'text-border-strong',
                            )}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-medium text-foreground">
                        {isOwn ? 'You' : 'Studio Member'}
                      </span>
                      {rev.is_verified_purchase && (
                        <Badge variant="success" className="gap-1">
                          <ShieldCheck className="h-3 w-3" />
                          Verified Buyer
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-tertiary">
                        {formatDate(rev.created_at)}
                      </span>
                      {isOwn && user && (
                        <button
                          type="button"
                          onClick={() =>
                            void deleteMutation.mutate({ reviewId: rev.id, userId: user.id })
                          }
                          aria-label="Delete your review"
                          className="text-tertiary hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {rev.title && (
                    <h4 className="text-sm font-semibold text-foreground">{rev.title}</h4>
                  )}
                  <p className="text-sm leading-relaxed text-muted-foreground">{rev.comment}</p>
                </article>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-12 text-center">
              <p className="text-sm font-medium text-foreground">No written reviews yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Be the first customer to share a note on this object.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
