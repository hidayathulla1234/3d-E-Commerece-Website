import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { SupabaseSetupNotice } from './SupabaseSetupNotice';

/**
 * Client-side UX guard for /admin routes.
 * Real authorization is enforced by PostgreSQL RLS (public.is_admin())
 * and server-side profiles.role === 'admin' checks inside Netlify Functions v2.
 */
export function AdminRoute({ children }: { children: ReactNode }) {
  const { isConfigured, isLoading, user, profile, isAdmin } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 md:py-28">
        <SupabaseSetupNotice />
      </section>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[50svh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Checking permissions" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  if (!profile || !isAdmin) {
    return (
      <section className="mx-auto flex min-h-[60svh] max-w-lg flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-subtle text-danger">
          <ShieldAlert className="h-6 w-6" strokeWidth={1.6} />
        </div>
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
          Admin access required
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Your account does not have administrator privileges. Admin access is strictly
          verified on the server and database layers.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Button asChild>
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/profile">Open Profile</Link>
          </Button>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
