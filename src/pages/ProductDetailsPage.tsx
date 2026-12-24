import { Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { getModelAssetBySlug } from '@/data/models';
import { getFallbackProductImage } from '@/data/productImages';
import { formatWeightSlabLabel } from '@/lib/api/shipping';
import { formatINR } from '@/lib/format';
import { useAuth } from '@/components/providers/AuthProvider';
import { useCart } from '@/components/providers/CartProvider';
import { useWishlist } from '@/components/providers/WishlistProvider';
import { useUIOverlay } from '@/components/layout/UIOverlayContext';
import {
  useProductBySlug,
  useProductsByIds,
  useRelatedProducts,
} from '@/hooks/queries/useProducts';
import { readRecentlyViewedIds, recordRecentlyViewed } from '@/lib/recentlyViewed';
import { LazyProductViewer3D } from '@/components/three/LazyScenes';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ProductReviews } from '@/components/product/ProductReviews';
import { ProductCard } from '@/components/product/ProductCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

export function ProductDetailsPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { openCart } = useUIOverlay();

  const productQuery = useProductBySlug(slug);
  const product = productQuery.data ?? null;
  const modelAsset = useMemo(() => getModelAssetBySlug(slug), [slug]);

  const activeVariants = useMemo(
    () =>
      [...(product?.product_variants ?? [])]
        .filter((v) => v.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
    [product],
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(() => readRecentlyViewedIds());

  useEffect(() => {
    setSelectedVariantId(activeVariants[0]?.id ?? null);
    setQuantity(1);
  }, [product?.id, activeVariants]);

  useEffect(() => {
    if (!product?.id) return;
    void recordRecentlyViewed(product.id, user?.id).then((ids) => {
      setRecentIds(ids.filter((id) => id !== product.id).slice(0, 4));
    });
  }, [product?.id, user?.id]);

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? activeVariants[0] ?? null;

  // Map selected Supabase variant -> matching 3D model finish option
  const viewerVariantId = useMemo(() => {
    if (!modelAsset || !selectedVariant) return modelAsset?.variants[0]?.id;
    const match = modelAsset.variants.find(
      (mv) =>
        (mv.materialVariantName &&
          selectedVariant.material_variant_name &&
          mv.materialVariantName.toLowerCase() ===
            selectedVariant.material_variant_name.toLowerCase()) ||
        mv.label.toLowerCase() === selectedVariant.name.toLowerCase(),
    );
    return match?.id ?? modelAsset.variants[0]?.id;
  }, [modelAsset, selectedVariant]);

  const relatedQuery = useRelatedProducts(product?.category_id, product?.id, 4);
  const recentQuery = useProductsByIds(recentIds);

  const availableQty = product
    ? selectedVariant
      ? Math.max(0, selectedVariant.stock_qty - selectedVariant.reserved_qty)
      : Math.max(0, product.stock_qty - product.reserved_qty)
    : 0;
  const maxSelectableQty = Math.min(25, Math.max(1, availableQty));
  const isOutOfStock = availableQty <= 0;
  const isLowStock = availableQty > 0 && availableQty <= (product?.low_stock_threshold ?? 0);

  const effectivePricePaise = product
    ? Math.max(0, product.price_paise + (selectedVariant?.price_delta_paise ?? 0))
    : 0;

  const sortedImages = useMemo(
    () =>
      [...(product?.product_images ?? [])].sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return a.sort_order - b.sort_order;
      }),
    [product?.product_images],
  );

  const fallbackImage = getFallbackProductImage(product?.slug);

  const productJsonLd = useMemo(() => {
    if (!product) return undefined;
    const primaryUrl = sortedImages[0]?.url ?? fallbackImage;
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.short_description || product.description,
      sku: selectedVariant?.sku ?? product.sku,
      ...(primaryUrl ? { image: [primaryUrl] } : {}),
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: (effectivePricePaise / 100).toFixed(2),
        availability: isOutOfStock
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
      },
      ...(product.review_count > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: Number(product.avg_rating).toFixed(2),
              reviewCount: product.review_count,
            },
          }
        : {}),
    };
  }, [
    product,
    selectedVariant?.sku,
    sortedImages,
    fallbackImage,
    effectivePricePaise,
    isOutOfStock,
  ]);

  if (productQuery.isLoading) {
    return (
      <div className="flex min-h-[60svh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!product) {
    return (
      <>
        <SEO title="Product Not Found" path={slug ? `/product/${slug}` : '/product'} noIndex />
        <section className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
            Product not found
          </h1>
          <p className="text-sm text-muted-foreground">
            This piece may have been archived or moved. Explore our active collection instead.
          </p>
          <Button asChild>
            <Link to="/shop">Back to Shop</Link>
          </Button>
        </section>
      </>
    );
  }

  const saved = isWishlisted(product.id);
  const specsEntries = Object.entries(
    (product.specs as Record<string, unknown> | null) ?? {},
  ).filter(([k, v]) => k !== 'planned_model' && v !== null && v !== undefined && v !== '');

  const handleAddToBag = async () => {
    if (isOutOfStock) return;
    await addItem({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      quantity,
      name: product.name,
      slug: product.slug,
      variantName: selectedVariant?.name ?? null,
      imageUrl: sortedImages[0]?.url ?? product.model_poster_url ?? fallbackImage,
      unitPricePaise: effectivePricePaise,
      weightSlab: product.weight_slab ?? '500g_1kg',
    });
    setJustAdded(true);
    openCart();
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <>
      <SEO
        title={product.seo_title || product.name}
        description={product.seo_description || product.short_description}
        path={`/product/${product.slug}`}
        jsonLd={productJsonLd}
      />

      <article className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8 space-y-16">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link to={product.category ? `/shop?category=${product.category.slug}` : '/shop'}>
              <ArrowLeft className="h-4 w-4" />
              {product.category ? product.category.name : 'Shop'}
            </Link>
          </Button>
          <span className="text-xs text-tertiary tabular-nums">
            SKU: {selectedVariant?.sku ?? product.sku}
          </span>
        </div>

        {/* Main Hero Split */}
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left: 3D Viewer OR Gallery */}
          <div className="lg:col-span-7">
            {modelAsset ? (
              <Suspense
                fallback={
                  <div className="flex h-[460px] items-center justify-center rounded-[2rem] border border-border bg-surface shadow-studio">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                }
              >
                <LazyProductViewer3D
                  asset={modelAsset}
                  selectedVariantId={viewerVariantId}
                  onSelectVariant={(mv) => {
                    const matched = activeVariants.find(
                      (v) =>
                        (v.material_variant_name &&
                          mv.materialVariantName &&
                          v.material_variant_name.toLowerCase() ===
                            mv.materialVariantName.toLowerCase()) ||
                        v.name.toLowerCase() === mv.label.toLowerCase(),
                    );
                    if (matched) setSelectedVariantId(matched.id);
                  }}
                  className="min-h-[460px]"
                />
              </Suspense>
            ) : (
              <ProductGallery
                name={product.name}
                categorySlug={product.category?.slug}
                images={sortedImages}
                fallbackUrl={fallbackImage}
              />
            )}
          </div>

          {/* Right: Purchase Panel */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {product.category && (
                  <Badge variant="secondary">{product.category.name}</Badge>
                )}
                {isOutOfStock ? (
                  <Badge variant="danger">Sold Out</Badge>
                ) : isLowStock ? (
                  <Badge variant="warning">Only {availableQty} left</Badge>
                ) : (
                  <Badge variant="success">In Stock ({availableQty})</Badge>
                )}
              </div>

              <h1 className="text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
                {product.name}
              </h1>

              {product.review_count > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold tabular-nums text-foreground">
                    {Number(product.avg_rating).toFixed(1)}
                  </span>
                  <span className="tabular-nums">({product.review_count} reviews)</span>
                </div>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-semibold tracking-[-0.03em] tabular-nums text-foreground">
                {formatINR(effectivePricePaise)}
              </span>
              {product.compare_at_price_paise &&
                product.compare_at_price_paise > effectivePricePaise && (
                  <span className="text-base tabular-nums text-tertiary line-through">
                    {formatINR(product.compare_at_price_paise)}
                  </span>
                )}
              <span className="text-xs text-tertiary">
                + 5% estimated tax at checkout · Free shipping
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle/50 px-3.5 py-2.5 text-xs text-muted-foreground">
              <Truck className="h-4 w-4 shrink-0 text-accent" />
              <span>
                Weight: <strong className="text-foreground">{formatWeightSlabLabel(product.weight_slab)}</strong> ·{' '}
                <strong className="text-foreground">Free shipping</strong> on all orders
              </span>
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {product.description}
            </p>

            {/* Variant Swatches */}
            {activeVariants.length > 0 && (
              <div className="space-y-2.5 border-t border-border pt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-[0.1em] text-tertiary">
                    Finish
                  </span>
                  <span className="font-medium text-foreground">
                    {selectedVariant?.name}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeVariants.map((variant) => {
                    const selected = variant.id === selectedVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity(1);
                        }}
                        aria-pressed={selected}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all',
                          selected
                            ? 'border-foreground bg-foreground text-background shadow-sm'
                            : 'border-border bg-surface text-foreground hover:border-border-strong',
                        )}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/15 dark:border-white/25"
                          style={{ backgroundColor: variant.hex_color ?? '#888888' }}
                          aria-hidden="true"
                        />
                        {variant.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Actions */}
            <div className="space-y-3 border-t border-border pt-5">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-11 items-center rounded-full border border-border bg-surface px-1">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-8 text-center text-sm font-medium tabular-nums text-foreground">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= maxSelectableQty || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.min(maxSelectableQty, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={isOutOfStock}
                  onClick={() => void handleAddToBag()}
                >
                  {justAdded ? (
                    <>
                      <Check className="h-4 w-4" />
                      Added to Bag
                    </>
                  ) : isOutOfStock ? (
                    'Out of Stock'
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      Add to Bag
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  onClick={() => void toggleWishlist(product.id)}
                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                  aria-pressed={saved}
                >
                  <Heart className={cn('h-4 w-4', saved && 'fill-danger text-danger')} />
                </Button>
              </div>
            </div>

            {/* Specifications */}
            {specsEntries.length > 0 && (
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
                  Specifications
                </p>
                <dl className="mt-3 divide-y divide-border text-sm">
                  {specsEntries.map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="capitalize text-muted-foreground">
                        {key.replace(/_/g, ' ')}
                      </dt>
                      <dd className="text-right font-medium text-foreground">
                        {String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {modelAsset && (
              <p className="text-[11px] text-tertiary">
                3D Model: {modelAsset.author} ({modelAsset.license}) ·{' '}
                <Link to="/about#credits" className="text-accent hover:underline">
                  Credits
                </Link>
              </p>
            )}
          </div>
        </div>

        {/* Reviews */}
        <ProductReviews
          productId={product.id}
          productSlug={product.slug}
          avgRating={Number(product.avg_rating)}
          reviewCount={product.review_count}
        />

        {/* Related Products */}
        {relatedQuery.data && relatedQuery.data.length > 0 && (
          <section className="space-y-6 border-t border-border pt-14">
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
              Related in {product.category?.name ?? 'Studio'}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedQuery.data.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed */}
        {recentQuery.data && recentQuery.data.length > 0 && (
          <>
            <Separator />
            <section className="space-y-6">
              <h2 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
                Recently viewed
              </h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {recentQuery.data.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </section>
          </>
        )}
      </article>
    </>
  );
}
