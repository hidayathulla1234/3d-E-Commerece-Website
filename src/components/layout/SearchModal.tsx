import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useUIOverlay } from './UIOverlayContext';

const QUICK_TERMS = ['Lounge chair', 'Studio lamp', 'Footwear', 'Seating', '3D view'];

export function SearchModal() {
  const { isSearchOpen, setSearchOpen, closeSearch } = useUIOverlay();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!isSearchOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, setSearchOpen]);

  const submitQuery = (raw: string) => {
    const trimmed = raw.trim();
    closeSearch();
    setQuery('');
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuery(query);
  };

  return (
    <Dialog open={isSearchOpen} onOpenChange={setSearchOpen}>
      <DialogContent className="p-0 overflow-hidden max-w-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Search ATELIER</DialogTitle>
          <DialogDescription>Search products, materials, and categories</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 border-b border-border">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search seating, lighting, footwear…"
            className="border-0 bg-transparent px-0 shadow-none focus-visible:bg-transparent focus-visible:ring-0 focus-visible:outline-none text-[15px]"
          />
          <Button type="submit" size="sm" className="mr-6 shrink-0">
            Search
          </Button>
        </form>
        <div className="px-5 py-4">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.08em] text-tertiary">
            Popular searches
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => submitQuery(term)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-border/60"
              >
                {term}
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
