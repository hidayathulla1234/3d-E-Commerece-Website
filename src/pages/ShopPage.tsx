import { useId, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Box, ChevronLeft, ChevronRight, Loader2, SlidersHorizontal, X } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { ProductCard } from '@/components/product/ProductCard';
import { useCategories } from '@/hooks/queries/useCategories';
import { useProducts } from '@/hooks/queries/useProducts';
import type { ProductSortOption } from '@/types/domain';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 12;

const SORT_OPTIONS: { value: ProductSortOption; label: string }[] = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

const PRICE_PRESETS = [
  { label: 'All prices', min: '', max: '' },
  { label: 'Under ₹10,000', min: '', max: '10000' },
  { label: '₹10,000 – ₹25,000', min: '10000', max: '25000' },
  { label: '₹25,000+', min: '25000', max: '' },
] as const;

export function ShopPage() {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const filterIdPrefix = useId();

  const categorySlug = searchParams.get('category') ?? routeCategorySlug ?? '';
  const sort = (searchParams.get('sort') as ProductSortOption) || 'popular';
  const minRupees = searchParams.get('min') ?? '';
  const maxRupees = searchParams.get('max') ?? '';
  const inStockOnly = searchParams.get('inStock') === '1';
  const only3D = searchParams.get('only3D') === '1';
  const page = Math.max(1, Number(searchParams.get('page') || '1') || 1);

  const minPricePaise =
    minRupees && Number.isFinite(Number(minRupees))
      ? Math.max(0, Math.round(Number(minRupees) * 100))
      : undefined;
  const maxPricePaise =
    maxRupees && Number.isFinite(Number(maxRupees))
      ? Math.max(0, Math.round(Number(maxRupees) * 100))
      : undefined;

  const categoriesQuery = useCategories();
  const productsQuery = useProducts({
    categorySlug: categorySlug || undefined,
    sort,
    minPricePaise,
    maxPricePaise,
    inStockOnly,
    only3D,
    page,
    pageSize: PAGE_SIZE,
  });

  const activeCategory = useMemo(
    () => categoriesQuery.data?.find((c) => c.slug === categorySlug) ?? null,
    [categoriesQuery.data, categorySlug],
  );

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, val] of Object.entries(updates)) {
      if (val === null || val === '') next.delete(key);
      else next.set(key, val);
    }
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = Boolean(
    categorySlug || minRupees || maxRupees || inStockOnly || only3D,
  );

  const renderFilterSidebar = (scope: string) => (
    <div className="space-y-7">
      {/* Categories */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
          Department
        </p>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => updateParams({ category: null })}
            className={cn(
              'flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors',
              !categorySlug
                ? 'bg-surface-subtle font-medium text-foreground'
                : 'text-muted-foreground hover:bg-surface-subtle/60 hover:text-foreground',
            )}
          >
            All Objects
          </button>
          {(categoriesQuery.data ?? []).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParams({ category: cat.slug })}
              className={cn(
                'flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors',
                categorySlug === cat.slug
                  ? 'bg-surface-subtle font-medium text-foreground'
                  : 'text-muted-foreground hover:bg-surface-subtle/60 hover:text-foreground',
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Presets & Range */}
      <div className="space-y-3 border-t border-border pt-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
          Price (INR)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const active = minRupees === preset.min && maxRupees === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  updateParams({
                    min: preset.min || null,
                    max: preset.max || null,
                  })
                }
                className={cn(
                  'rounded-full border px-3 py-1 text-xs transition-colors',
                  active
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="space-y-1">
            <Label htmlFor={`${filterIdPrefix}-${scope}-min`} className="text-[11px] text-tertiary">
              Min (₹)
            </Label>
            <Input
              id={`${filterIdPrefix}-${scope}-min`}
              type="number"
              min={0}
              placeholder="0"
              value={minRupees}
              onChange={(e) => updateParams({ min: e.target.value || null })}
              className="h-9 text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${filterIdPrefix}-${scope}-max`} className="text-[11px] text-tertiary">
              Max (₹)
            </Label>
            <Input
              id={`${filterIdPrefix}-${scope}-max`}
              type="number"
              min={0}
              placeholder="Any"
              value={maxRupees}
              onChange={(e) => updateParams({ max: e.target.value || null })}
              className="h-9 text-xs tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Availability & 3D Toggles */}
      <div className="space-y-3 border-t border-border pt-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
          Attributes
        </p>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm">
          <span>In stock only</span>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParams({ inStock: e.target.checked ? '1' : null })}
            className="h-4 w-4 accent-[var(--accent)]"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Box className="h-3.5 w-3.5 text-accent" />
            3D Viewer Ready
          </span>
          <input
            type="checkbox"
            checked={only3D}
            onChange={(e) => updateParams({ only3D: e.target.checked ? '1' : null })}
            className="h-4 w-4 accent-[var(--accent)]"
          />
        </label>
      </div>

      {hasActiveFilters && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          onClick={clearAllFilters}
        >
          <X className="h-3.5 w-3.5" />
          Reset All Filters
        </Button>
      )}
    </div>
  );

  const pageTitle = activeCategory ? `${activeCategory.name} · Shop` : 'Shop Collection';

  return (
    <>
      <SEO
        title={pageTitle}
        path={categorySlug ? `/shop?category=${categorySlug}` : '/shop'}
        description={
          activeCategory?.description ||
          'Explore ATELIER industrial design objects, interactive 3D pieces, lighting, seating, and footwear.'
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
              Catalog
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
              {activeCategory ? activeCategory.name : 'Shop Collection'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {activeCategory?.description ||
                'Sculptural seating, iridescent lighting, architectural footwear, and precision studio objects.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Mobile Filter Drawer */}
            <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters
                  {hasActiveFilters && <Badge variant="accent">Active</Badge>}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="max-w-xs overflow-y-auto p-6">
                <SheetHeader className="px-0 pt-0">
                  <SheetTitle>Filter Catalog</SheetTitle>
                  <SheetDescription>Refine by department, price, stock & 3D.</SheetDescription>
                </SheetHeader>
                <div className="mt-6">{renderFilterSidebar('mobile')}</div>
              </SheetContent>
            </Sheet>

            {/* Sort Select */}
            <div className="flex items-center gap-2">
              <Label htmlFor="shop-sort" className="sr-only">
                Sort products
              </Label>
              <select
                id="shop-sort"
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value })}
                className="h-9 rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <aside className="hidden lg:col-span-3 lg:block">{renderFilterSidebar('desktop')}</aside>

          <div className="lg:col-span-9 space-y-6">
            {/* Result Count */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {productsQuery.data
                  ? `Showing ${productsQuery.data.items.length} of ${productsQuery.data.total} objects`
                  : 'Loading catalog…'}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="font-medium text-accent hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>

            {productsQuery.isLoading ? (
              <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-border bg-surface">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : productsQuery.isError ? (
              <div className="rounded-2xl border border-danger/30 bg-danger-subtle p-6 text-sm text-danger">
                Unable to load products: {productsQuery.error.message}
              </div>
            ) : productsQuery.data && productsQuery.data.items.length > 0 ? (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {productsQuery.data.items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Pagination */}
                {productsQuery.data.totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-border pt-6">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => updateParams({ page: String(page - 1) }, false)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      Page {page} of {productsQuery.data.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= productsQuery.data.totalPages}
                      onClick={() => updateParams({ page: String(page + 1) }, false)}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-16 text-center">
                <p className="text-base font-medium text-foreground">
                  No studio objects match these filters
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Try widening your price range or clearing active attributes.
                </p>
                <Button variant="outline" size="sm" className="mt-5" onClick={clearAllFilters}>
                  Reset Filters
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
