import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Loader2, ShoppingBag, Trash2 } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { useAuth } from '@/components/providers/AuthProvider';
import { useCart } from '@/components/providers/CartProvider';
import { useWishlist } from '@/components/providers/WishlistProvider';
import { useUIOverlay } from '@/components/layout/UIOverlayContext';
import { useProductsByIds } from '@/hooks/queries/useProducts';
import { ProductVisual } from '@/components/product/ProductVisual';
import { getFallbackProductImage } from '@/data/productImages';
import { formatINR } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ProductWithDetails } from '@/types/domain';

export function WishlistPage() {
  const { user } = useAuth();
  const { productIds, isLoading: wishlistLoading, removeWishlist } = useWishlist();
  const { addItem } = useCart();
  const { openCart } = useUIOverlay();
  const productsQuery = useProductsByIds(productIds);

  const handleMoveToBag = async (product: ProductWithDetails) => {
    const defaultVariant = [...(product.product_variants ?? [])]
      .filter((v) => v.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)[0] ?? null;

    const available = defaultVariant
      ? defaultVariant.stock_qty - defaultVariant.reserved_qty
      : product.stock_qty - product.reserved_qty;
    if (available <= 0) return;

    const sortedImgs = [...(product.product_images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    });

    await addItem({
      productId: product.id,
      variantId: defaultVariant?.id ?? null,
      quantity: 1,
      name: product.name,
      slug: product.slug,
      variantName: defaultVariant?.name ?? null,
      imageUrl:
        sortedImgs[0]?.url ??
        product.model_poster_url ??
        getFallbackProductImage(product.slug),
      unitPricePaise: Math.max(
        0,
        product.price_paise + (defaultVariant?.price_delta_paise ?? 0),
      ),
      weightSlab: product.weight_slab ?? '500g_1kg',
    });
    await removeWishlist(product.id);
    openCart();
  };

  return (
    <>
      <SEO title="Wishlist" path="/wishlist" noIndex />
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20 lg:px-8 space-y-8">
        <div className="flex flex-col justify-between gap-3 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
              Saved Objects
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
              Wishlist
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {user
                ? 'Synced across sessions with your ATELIER account.'
                : 'Saved locally in your browser — merges automatically when you sign in.'}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/shop">Explore Shop</Link>
          </Button>
        </div>

        {wishlistLoading || productsQuery.isLoading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-border bg-surface">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : productsQuery.data && productsQuery.data.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {productsQuery.data.map((product) => {
              const available = Math.max(0, product.stock_qty - product.reserved_qty);
              const primaryImage =
                [...(product.product_images ?? [])].sort(
                  (a, b) => a.sort_order - b.sort_order,
                )[0]?.url ?? getFallbackProductImage(product.slug);

              return (
                <article
                  key={product.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-card"
                >
                  <div>
                    <Link to={`/product/${product.slug}`} className="block overflow-hidden rounded-xl">
                      <ProductVisual
                        name={product.name}
                        categorySlug={product.category?.slug}
                        imageUrl={primaryImage}
                        className="aspect-[4/3] w-full rounded-xl"
                      />
                    </Link>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <Badge variant={available > 0 ? 'success' : 'danger'}>
                        {available > 0 ? 'In Stock' : 'Sold Out'}
                      </Badge>
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        {formatINR(product.price_paise)}
                      </span>
                    </div>
                    <Link
                      to={`/product/${product.slug}`}
                      className="mt-2 block text-base font-semibold tracking-[-0.02em] text-foreground hover:text-accent"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {product.short_description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-border pt-3.5">
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={available <= 0}
                      onClick={() => void handleMoveToBag(product)}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Move to Bag
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${product.name} from wishlist`}
                      onClick={() => void removeWishlist(product.id)}
                      className="text-tertiary hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-20 text-center">
            <Heart className="mx-auto h-8 w-8 text-tertiary" strokeWidth={1.35} />
            <p className="mt-4 text-base font-medium text-foreground">
              Your wishlist is empty
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Tap the heart icon on any studio piece to save it here.
            </p>
            <Button asChild className="mt-6">
              <Link to="/shop">
                Discover Objects
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
