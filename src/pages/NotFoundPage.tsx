import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <>
      <SEO title="Page Not Found" description="This page could not be found." noIndex />
      <section className="mx-auto flex min-h-[60svh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tertiary tabular-nums">
          Error 404
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
          Page not found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The page you requested does not exist or may have moved.
        </p>
        <div className="mt-8 flex items-center gap-3">
          <Button asChild>
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Go Home
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/shop">Open Shop</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
