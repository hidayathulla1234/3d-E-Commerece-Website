import type { ReactNode } from 'react';
import { SEO } from '@/components/seo/SEO';
import { useAuth } from '@/components/providers/AuthProvider';
import { SupabaseSetupNotice } from '@/components/auth/SupabaseSetupNotice';

interface AuthCardLayoutProps {
  title: string;
  subtitle: string;
  path: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCardLayout({
  title,
  subtitle,
  path,
  children,
  footer,
}: AuthCardLayoutProps) {
  const { isConfigured } = useAuth();

  return (
    <>
      <SEO title={title} description={subtitle} path={path} noIndex />
      <section className="mx-auto flex min-h-[calc(100svh-12rem)] max-w-md flex-col justify-center px-4 py-16 sm:px-6">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-tertiary">
            ATELIER Account
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground">
            {title}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-studio sm:p-8 space-y-5">
          {!isConfigured && <SupabaseSetupNotice compact />}
          {children}
        </div>

        {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
      </section>
    </>
  );
}
