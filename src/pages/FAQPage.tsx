import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { Input } from '@/components/ui/input';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { FAQ_ENTRIES } from '@/data/siteContent';

export function FAQPage() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_ENTRIES;
    return FAQ_ENTRIES.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <>
      <SEO
        title="FAQ"
        path="/faq"
        description="Answers to common questions about ATELIER 3D viewers, shipping, stock reservations, and Razorpay test payments."
      />
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
          Support
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
          Frequently asked questions
        </h1>
        <div className="relative mt-8">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter questions (e.g. 3D, Razorpay, shipping)…"
            className="pl-11"
            aria-label="Filter FAQ questions"
          />
        </div>

        <div className="mt-8 rounded-2xl border border-border bg-surface px-6 shadow-card">
          {filtered.length > 0 ? (
            <Accordion type="single" collapsible>
              {filtered.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionContent>{item.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No questions matched “{query}”. Try another keyword.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
