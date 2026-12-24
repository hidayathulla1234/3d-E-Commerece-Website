import { Link } from 'react-router-dom';
import { Armchair, ArrowRight, Box, Camera, Footprints, LampFloor, Loader2 } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { ProductCard3D } from '@/components/product/ProductCard3D';
import { useCategories, useCategoryProductCounts } from '@/hooks/queries/useCategories';
import { getFallbackCategoryImage } from '@/data/productImages';
import { optimizeImageUrl } from '@/lib/cloudinary';

function getCategoryIcon(slug: string) {
  switch (slug) {
    case 'seating':
      return Armchair;
    case 'lighting':
      return LampFloor;
    case 'footwear':
      return Footprints;
    case 'studio-objects':
      return Camera;
    default:
      return Box;
  }
}

export function CategoriesPage() {
  const categoriesQuery = useCategories();
  const countsQuery = useCategoryProductCounts();

  return (
    <>
      <SEO
        title="Categories"
        path="/categories"
        description="Explore ATELIER departments — Seating, Lighting, Footwear, and Studio Objects."
      />
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            Departments
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
            Curated studio categories
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Every collection is organized by spatial purpose, tactile material, and
            real-time 3D inspectability.
          </p>
        </div>

        {categoriesQuery.isLoading ? (
          <div className="mt-12 flex min-h-[260px] items-center justify-center rounded-2xl border border-border bg-surface">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {(categoriesQuery.data ?? []).map((cat) => {
              const Icon = getCategoryIcon(cat.slug);
              const count = countsQuery.data?.[cat.id] ?? 0;
              const imgUrl =
                optimizeImageUrl(cat.image_url, 900) ?? getFallbackCategoryImage(cat.slug);

              return (
                <ProductCard3D key={cat.id} maxTilt={4.5}>
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="group flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] border border-border bg-surface p-6 shadow-card transition-shadow duration-300 hover:shadow-card-hover sm:p-8"
                  >
                    <div>
                      <div className="mb-6 flex aspect-[16/9] items-center justify-center overflow-hidden rounded-2xl bg-surface-subtle">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={cat.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-border-strong bg-surface shadow-card transition-transform duration-300 group-hover:scale-110">
                            <Icon className="h-8 w-8 text-foreground" strokeWidth={1.3} />
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-medium uppercase tracking-[0.1em] text-tertiary tabular-nums">
                        {count} {count === 1 ? 'object' : 'objects'}
                      </p>
                      <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground">
                        {cat.name}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {cat.description}
                      </p>
                    </div>

                    <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                      Browse {cat.name}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </ProductCard3D>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
