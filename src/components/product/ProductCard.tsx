import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Check, Heart, Plus, Star } from 'lucide-react';
import type { ProductWithDetails } from '@/types/domain';
import { getModelAssetBySlug } from '@/data/models';
import { getFallbackProductImage } from '@/data/productImages';
import { formatINR } from '@/lib/format';
import { useCart } from '@/components/providers/CartProvider';
import { useWishlist } from '@/components/providers/WishlistProvider';
import { useUIOverlay } from '@/components/layout/UIOverlayContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ProductCard3D } from './ProductCard3D';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: ProductWithDetails;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { openCart } = useUIOverlay();
  const [justAdded, setJustAdded] = useState(false);

  const sortedImages = [...(product.product_images ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });
  const primaryImage =
    sortedImages[0]?.url ??
    product.model_poster_url ??
    getFallbackProductImage(product.slug);

  const activeVariants = (product.product_variants ?? [])
    .filter((v) => v.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const defaultVariant = activeVariants[0] ?? null;

  const availableQty = defaultVariant
    ? Math.max(0, defaultVariant.stock_qty - defaultVariant.reserved_qty)
    : Math.max(0, product.stock_qty - product.reserved_qty);
  const isOutOfStock = availableQty <= 0;
  const isLowStock = availableQty > 0 && availableQty <= product.low_stock_threshold;

  const has3D = Boolean(product.model_glb_url || getModelAssetBySlug(product.slug));
  const saved = isWishlisted(product.id);

  const handleQuickAdd = async () => {
    if (isOutOfStock) return;
    await addItem({
      productId: product.id,
      variantId: defaultVariant?.id ?? null,
      quantity: 1,
      name: product.name,
      slug: product.slug,
      variantName: defaultVariant?.name ?? null,
      imageUrl: primaryImage,
      unitPricePaise: Math.max(
        0,
        product.price_paise + (defaultVariant?.price_delta_paise ?? 0),
      ),
      weightSlab: product.weight_slab ?? '500g_1kg',
    });
    setJustAdded(true);
    openCart();
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <ProductCard3D className="h-full">
      <article className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-card transition-shadow duration-300 hover:shadow-card-hover">
        <div>
          {/* Visual Header */}
          <div className="relative overflow-hidden rounded-xl">
            <Link to={`/product/${product.slug}`} className="block">
              <ProductVisual
                name={product.name}
                categorySlug={product.category?.slug}
                imageUrl={primaryImage}
                width={640}
                className="aspect-[4/3] w-full rounded-xl"
              />
            </Link>

            <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
              {has3D && (
                <Badge variant="accent" className="gap-1 bg-surface/90 text-foreground backdrop-blur-md">
                  <Box className="h-3 w-3 text-accent" />
                  3D
                </Badge>
              )}
              {isOutOfStock ? (
                <Badge variant="danger">Sold out</Badge>
              ) : isLowStock ? (
                <Badge variant="warning">Only {availableQty} left</Badge>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => void toggleWishlist(product.id)}
              aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              aria-pressed={saved}
              className={cn(
                'absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface/90 backdrop-blur-md transition-colors',
                saved ? 'text-danger' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Heart className={cn('h-4 w-4', saved && 'fill-current')} />
            </button>
          </div>

          {/* Metadata */}
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-tertiary">
              <span className="truncate">{product.category?.name ?? 'Studio'}</span>
              {product.review_count > 0 && (
                <span className="inline-flex items-center gap-1 tabular-nums text-foreground">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {Number(product.avg_rating).toFixed(1)}
                  <span className="text-tertiary">({product.review_count})</span>
                </span>
              )}
            </div>

            <Link
              to={`/product/${product.slug}`}
              className="block text-base font-semibold tracking-[-0.02em] text-foreground transition-colors hover:text-accent"
            >
              {product.name}
            </Link>
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {product.short_description}
            </p>
          </div>
        </div>

        {/* Price + Variants + Quick Add */}
        <div className="mt-5 space-y-3 border-t border-border pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {formatINR(product.price_paise)}
              </span>
              {product.compare_at_price_paise &&
                product.compare_at_price_paise > product.price_paise && (
                  <span className="text-xs tabular-nums text-tertiary line-through">
                    {formatINR(product.compare_at_price_paise)}
                  </span>
                )}
            </div>

            {activeVariants.length > 0 && (
              <div className="flex items-center gap-1" aria-label={`${activeVariants.length} finishes available`}>
                {activeVariants.slice(0, 4).map((v) => (
                  <span
                    key={v.id}
                    title={v.name}
                    className="h-3 w-3 rounded-full border border-black/15 dark:border-white/25"
                    style={{ backgroundColor: v.hex_color ?? '#888888' }}
                  />
                ))}
              </div>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            variant={justAdded ? 'secondary' : 'outline'}
            className="w-full"
            disabled={isOutOfStock}
            onClick={() => void handleQuickAdd()}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" />
                Added to Bag
              </>
            ) : isOutOfStock ? (
              'Out of Stock'
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add to Bag
              </>
            )}
          </Button>
        </div>
      </article>
    </ProductCard3D>
  );
}
