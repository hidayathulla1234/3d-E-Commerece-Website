import { Database, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export function SupabaseSetupNotice({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning-subtle px-4 py-3 text-xs leading-relaxed text-foreground"
      >
        <Database className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <span>
          <strong>Supabase keys not added yet.</strong> Add{' '}
          <code className="rounded bg-surface px-1 py-0.5 text-[11px]">VITE_SUPABASE_URL</code>{' '}
          and{' '}
          <code className="rounded bg-surface px-1 py-0.5 text-[11px]">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          to <code className="rounded bg-surface px-1 py-0.5 text-[11px]">.env</code> to
          enable live sign-in and database sync.
        </span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 text-center shadow-card">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-warning-subtle text-warning">
        <Database className="h-6 w-6" strokeWidth={1.6} />
      </div>
      <h2 className="text-xl font-semibold tracking-[-0.025em] text-foreground">
        Connect Supabase to unlock this area
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Authentication, profile management, and role-protected routes are ready. Create
        your Supabase project, run the migrations in{' '}
        <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs">
          supabase/migrations/
        </code>
        , and add your public keys to{' '}
        <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs">.env</code>.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/login"
          className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          View Sign In Page
        </Link>
        <a
          href="https://supabase.com/dashboard"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border-strong px-5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
        >
          Open Supabase
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
