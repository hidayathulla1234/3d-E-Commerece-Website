import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { SupabaseSetupNotice } from './SupabaseSetupNotice';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isConfigured, isLoading, user } = useAuth();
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
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading session" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return <>{children}</>;
}
