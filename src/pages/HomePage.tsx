import { Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Tag,
  Zap,
} from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MODEL_ASSET_LIST } from '@/data/models';
import { getFallbackProductImage } from '@/data/productImages';
import { LazyProductViewer3D } from '@/components/three/LazyScenes';
import { ProductCard } from '@/components/product/ProductCard';
import { useProducts } from '@/hooks/queries/useProducts';
import { useCategories } from '@/hooks/queries/useCategories';
import type { ProductSortOption } from '@/types/domain';
import { cn } from '@/lib/utils';

interface HeroSlide {
  badge: string;
  discountBadge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaTo: string;
  promoCode: string;
  imageUrl: string;
  imageAlt: string;
  productSlug: string;
  gradientClass: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    badge: "TODAY'S MEGA DEAL",
    discountBadge: 'UP TO 30% OFF',
    title: 'Electronics & Audio Essentials',
    subtitle:
      'Discover wireless headphones, 10,000mAh fast-charge power banks, smart watches, and compact keyboards.',
    ctaLabel: 'Explore Electronics',
    ctaTo: '/shop?category=electronics',
    promoCode: 'WELCOME10',
    imageUrl: '/images/products/power-bank-10000mah.jpg',
    imageAlt: 'Matte black 10,000mAh USB-C fast charging power bank',
    productSlug: 'power-bank-10000mah',
    gradientClass: 'from-[#23207a] via-[#342da8] to-[#2e359e]',
  },
  {
    badge: 'FESTIVE COLLECTION',
    discountBadge: 'STARTING AT ₹299',
    title: 'Handcrafted Fashion & Daily Wear',
    subtitle:
      'Crimson silk sarees with gold zari borders, breathable linen shirts, utility jackets, and slate fleece hoodies.',
    ctaLabel: 'Explore Fashion',
    ctaTo: '/shop?category=fashion',
    promoCode: 'WELCOME10',
    imageUrl: '/images/products/saree-crimson-silk.jpg',
    imageAlt: 'Folded deep crimson silk saree with brushed-gold zari border',
    productSlug: 'saree-crimson-silk',
    gradientClass: 'from-[#5a1632] via-[#7f1d3e] to-[#4c1d4c]',
  },
  {
    badge: 'PANTRY & SKINCARE',
    discountBadge: 'FRESH ARRIVALS',
    title: 'Pure Grocery & Clean Beauty',
    subtitle:
      'Cold-pressed cooking oil, Chikmagalur Arabica coffee, wild forest honey, Vitamin C serum, and daily SPF 50.',
    ctaLabel: 'Explore Grocery',
    ctaTo: '/shop?category=grocery',
    promoCode: 'WELCOME10',
    imageUrl: '/images/products/raw-forest-honey-500g.jpg',
    imageAlt: 'Clear faceted glass jar of golden wild forest honey',
    productSlug: 'raw-forest-honey-500g',
    gradientClass: 'from-[#14433a] via-[#1c5c4e] to-[#1b4353]',
  },
  {
    badge: 'INTERACTIVE 3D STUDIO',
    discountBadge: 'LIVE 3D MODELS',
    title: 'Sculptural Seating & Lighting',
    subtitle:
      'Rotate, zoom, and switch finishes in real time on our flagship lounge chairs, velvet sofas, and studio lamps.',
    ctaLabel: 'Explore Seating',
    ctaTo: '/shop?category=seating',
    promoCode: 'WELCOME10',
    imageUrl: '/images/products/sheen-lounge-chair.jpg',
    imageAlt: 'Sculptural velvet lounge chair with tapered matte-walnut legs',
    productSlug: 'sheen-lounge-chair',
    gradientClass: 'from-[#1f2937] via-[#312e81] to-[#1e3a5f]',
  },
];

function ScenePlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-full min-h-[320px] w-full flex-col items-center justify-center p-6 text-center">
      <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-border-strong bg-surface shadow-card">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
    </div>
  );
}

export function HomePage() {
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<ProductSortOption>('popular');
  const [showroomId, setShowroomId] = useState(MODEL_ASSET_LIST[0].id);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data ?? [];

  const catalogQuery = useProducts({
    categorySlug: activeCategory === 'all' ? undefined : activeCategory,
    sort: sortBy,
    page: 1,
    pageSize: 64,
  });

  const activeSlide = HERO_SLIDES[slideIndex];
  const activeShowroomAsset =
    MODEL_ASSET_LIST.find((m) => m.id === showroomId) ?? MODEL_ASSET_LIST[0];

  const allItems = catalogQuery.data?.items ?? [];
  const totalCount = catalogQuery.data?.total ?? 0;
  // Prioritize products that have real unique images so the storefront grid looks complete
  const products = (
    activeCategory === 'all'
      ? allItems.filter(
          (p) =>
            (p.product_images && p.product_images.length > 0) ||
            Boolean(getFallbackProductImage(p.slug)),
        )
      : allItems
  ).slice(0, 12);

  const handlePrev = () =>
    setSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const handleNext = () => setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);

  return (
    <>
      <SEO
        title="ATELIER — Prime Marketplace & 3D Studio"
        path="/"
        description="Shop fashion, electronics, home & living, grocery, beauty, toys, and interactive 3D studio objects with fast checkout and 5% estimated tax."
      />

      {/* Category Strip Bar (below navbar) */}
      <div className="border-b border-border bg-surface/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={cn(
              'shrink-0 border-b-2 px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm',
              activeCategory === 'all'
                ? 'border-accent text-accent'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={cn(
                  'shrink-0 border-b-2 px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm',
                  active
                    ? 'border-accent text-accent'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vibrant Mega-Deal Hero Carousel Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        <div
          className={cn(
            'relative overflow-hidden rounded-3xl bg-gradient-to-br text-white shadow-studio transition-colors duration-500',
            activeSlide.gradientClass,
          )}
        >
          {/* Subtle dot-grid overlay */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
            aria-hidden="true"
          />

          {/* Discount pill (top right) */}
          <span className="absolute right-5 top-5 z-10 rounded-full bg-red-600 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-md">
            {activeSlide.discountBadge}
          </span>

          {/* Left / Right arrows */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous featured slide"
            className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next featured slide"
            className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="relative grid items-center gap-8 px-12 py-10 sm:px-14 md:grid-cols-12 md:py-12">
            <div className="space-y-4 md:col-span-7">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
                <Zap className="h-3.5 w-3.5 text-amber-300" />
                {activeSlide.badge}
              </div>

              <h1 className="text-balance text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl">
                {activeSlide.title}
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
                {activeSlide.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  asChild
                  size="lg"
                  className="bg-white text-neutral-950 hover:bg-white/90"
                >
                  <Link to={activeSlide.ctaTo}>
                    {activeSlide.ctaLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs text-white/95 backdrop-blur-sm">
                  <Tag className="h-3.5 w-3.5 text-emerald-300" />
                  Use Promo: <strong className="font-semibold">{activeSlide.promoCode}</strong>
                </span>
              </div>
            </div>

            {/* Tilted 3D Product Preview Card */}
            <div className="flex items-center justify-center md:col-span-5">
              <Link
                to={`/product/${activeSlide.productSlug}`}
                className="group relative block w-full max-w-[260px] rotate-3 overflow-hidden rounded-3xl border border-white/25 bg-white/95 p-3 shadow-2xl transition-transform duration-300 hover:rotate-0 hover:scale-[1.03]"
              >
                <img
                  src={activeSlide.imageUrl}
                  alt={activeSlide.imageAlt}
                  className="aspect-square w-full rounded-2xl object-cover"
                />
              </Link>
            </div>
          </div>

          {/* Slide Dots */}
          <div className="relative flex items-center justify-center gap-1.5 pb-4">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={cn(
                  'h-2 rounded-full transition-all',
                  idx === slideIndex ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/70',
                )}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Collection Header + Live Product Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-[-0.025em] text-foreground">
              {activeCategory === 'all'
                ? 'Featured Collection'
                : `${categories.find((c) => c.slug === activeCategory)?.name ?? 'Collection'} Collection`}
            </h2>
            <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {totalCount} Items
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="home-sort" className="text-xs font-medium text-muted-foreground">
              Sort By:
            </label>
            <select
              id="home-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'popular' | 'price_asc' | 'price_desc' | 'newest')
              }
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
            >
              <option value="popular">Featured / Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        {catalogQuery.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[360px] animate-pulse rounded-2xl border border-border bg-surface-subtle"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-12 text-center">
            <p className="text-sm text-muted-foreground">
              No products found in this category yet.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setActiveCategory('all')}
            >
              View all categories
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-center">
          <Button asChild variant="outline" size="lg">
            <Link
              to={
                activeCategory === 'all'
                  ? '/shop'
                  : `/shop?category=${encodeURIComponent(activeCategory)}`
              }
            >
              View all {totalCount || 64} products
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Interactive 3D Showroom Section */}
      <section className="border-t border-border bg-surface-subtle/35">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <Badge variant="secondary">Interactive 3D Showroom</Badge>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
                Rotate, zoom &amp; switch finishes
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
                Inspect our 4 live .glb models directly in your browser.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {MODEL_ASSET_LIST.map((asset) => {
                const active = asset.id === activeShowroomAsset.id;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setShowroomId(asset.id)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all',
                      active
                        ? 'border-foreground bg-foreground text-background shadow-sm'
                        : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {asset.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <Suspense
                fallback={
                  <div className="flex h-[420px] items-center justify-center rounded-[2rem] border border-border bg-surface shadow-studio">
                    <ScenePlaceholder label={`Loading ${activeShowroomAsset.name}…`} />
                  </div>
                }
              >
                <LazyProductViewer3D
                  key={activeShowroomAsset.id}
                  asset={activeShowroomAsset}
                  className="min-h-[420px]"
                />
              </Suspense>
            </div>
            <div className="space-y-4 lg:col-span-4 lg:pl-4">
              <Badge variant="secondary">{activeShowroomAsset.license}</Badge>
              <h3 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
                {activeShowroomAsset.name}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {activeShowroomAsset.subtitle}
              </p>
              <Button asChild>
                <Link to={`/product/${activeShowroomAsset.productSlug}`}>
                  Open product view
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
