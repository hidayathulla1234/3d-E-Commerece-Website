import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface RouteShellPageProps {
  title: string;
  eyebrow: string;
  description: string;
  phaseLabel: string;
  plannedFeatures: string[];
  path: string;
  noIndex?: boolean;
}

export function RouteShellPage({
  title,
  eyebrow,
  description,
  phaseLabel,
  plannedFeatures,
  path,
  noIndex = false,
}: RouteShellPageProps) {
  return (
    <>
      <SEO title={title} description={description} path={path} noIndex={noIndex} />
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
        <Badge variant="accent" className="mb-5">
          <Layers className="h-3 w-3" />
          {phaseLabel}
        </Badge>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {description}
        </p>

        <div className="mt-10 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-foreground">
            Scheduled capabilities for this route
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {plannedFeatures.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2.5 text-sm text-muted-foreground"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild variant="default">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/about">View Architecture & Credits</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
