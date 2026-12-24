import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, Search } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { ProductCard } from '@/components/product/ProductCard';
import { useSearchProducts } from '@/hooks/queries/useProducts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const SUGGESTED_QUERIES = ['Sheen', 'Velvet', 'Lamp', 'Runner', 'Camera', 'Desk'];

export function SearchResultsPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q')?.trim() ?? '';
  const [draft, setDraft] = useState(q);
  const searchQuery = useSearchProducts(q);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) {
      setParams({}, { replace: true });
      return;
    }
    setParams({ q: trimmed });
  };

  return (
    <>
      <SEO
        title={q ? `Results for “${q}”` : 'Search Catalog'}
        path={q ? `/search?q=${encodeURIComponent(q)}` : '/search'}
        description="Search ATELIER products using PostgreSQL full-text search."
      />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            Full-Text Search
          </p>
          <h1 className="text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
            {q ? `Results for “${q}”` : 'Search ATELIER'}
          </h1>

          <form onSubmit={handleSearch} className="flex gap-2 pt-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Search chairs, lamps, sneakers, SKUs…"
                className="pl-10"
                aria-label="Search query"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
            <span className="text-tertiary">Try:</span>
            {SUGGESTED_QUERIES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setDraft(term);
                  setParams({ q: term });
                }}
                className="rounded-full border border-border bg-surface px-2.5 py-1 text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        {!q ? (
          <div className="rounded-2xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-16 text-center">
            <p className="text-sm font-medium text-foreground">
              Enter a keyword above to search the studio catalog
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Powered by GIN-indexed PostgreSQL full-text search.
            </p>
          </div>
        ) : searchQuery.isLoading ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-border bg-surface">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : searchQuery.data && searchQuery.data.items.length > 0 ? (
          <div className="space-y-5">
            <p className="text-xs text-muted-foreground tabular-nums">
              Found {searchQuery.data.total}{' '}
              {searchQuery.data.total === 1 ? 'object' : 'objects'}
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {searchQuery.data.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-16 text-center">
            <p className="text-base font-medium text-foreground">
              No objects found for “{q}”
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a broader term or browse all studio collections.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-5">
              <Link to="/shop">Browse Full Shop</Link>
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
