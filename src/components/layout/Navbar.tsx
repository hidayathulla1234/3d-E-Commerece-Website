import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { useCart } from '@/components/providers/CartProvider';
import { useWishlist } from '@/components/providers/WishlistProvider';
import { useUIOverlay } from './UIOverlayContext';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

const PRIMARY_LINKS = [
  { label: 'Shop', to: '/shop' },
  { label: 'Categories', to: '/categories' },
  { label: 'About', to: '/about' },
  { label: 'Track Order', to: '/track-order' },
] as const;

export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-[0.14em] text-foreground">
      <svg
        width="20"
        height="20"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path
          d="M16 7L24.5 23H20.4L16 14.5L11.6 23H7.5L16 7Z"
          className="fill-primary-foreground"
        />
        <circle cx="16" cy="22.3" r="2" className="fill-accent" />
      </svg>
      <span>ATELIER</span>
    </span>
  );
}

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, profile, isAdmin } = useAuth();
  const { itemCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { openSearch, openCart } = useUIOverlay();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = (profile?.full_name || user?.email || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <header className="sticky top-0 z-40 w-full border-b glass-surface transition-colors">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile trigger + Brand */}
        <div className="flex items-center gap-2">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="max-w-xs">
              <SheetHeader>
                <SheetTitle>
                  <BrandMark />
                </SheetTitle>
                <SheetDescription>Objects in dimension</SheetDescription>
              </SheetHeader>
              <nav className="flex flex-col gap-1 p-4" aria-label="Mobile navigation">
                {[
                  { label: 'Home', to: '/' },
                  ...PRIMARY_LINKS,
                  { label: 'Wishlist', to: '/wishlist' },
                  { label: 'Orders', to: '/orders' },
                  { label: 'Profile', to: '/profile' },
                  { label: 'Contact', to: '/contact' },
                  { label: 'FAQ', to: '/faq' },
                  { label: 'Admin', to: '/admin' },
                ].map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-surface-subtle text-foreground'
                          : 'text-muted-foreground hover:bg-surface-subtle/70 hover:text-foreground',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </SheetContent>
          </Sheet>

          <Link to="/" aria-label="ATELIER Home" className="focus-visible:rounded-md">
            <BrandMark />
          </Link>
        </div>

        {/* Center: Primary links */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {PRIMARY_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-3.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] transition-colors',
                  isActive
                    ? 'bg-surface-subtle text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={openSearch}
            className="hidden sm:inline-flex gap-2 rounded-full border border-border bg-surface-subtle/70 px-3 text-xs text-muted-foreground hover:text-foreground"
            aria-label="Search store"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
            <kbd className="hidden lg:inline-flex items-center rounded border border-border bg-surface px-1.5 py-0.5 font-sans text-[10px] font-medium text-tertiary">
              Ctrl K
            </kbd>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={openSearch}
            className="sm:hidden"
            aria-label="Search store"
          >
            <Search className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          <Button variant="ghost" size="icon" asChild className="relative hidden sm:inline-flex">
            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistCount} ${wishlistCount === 1 ? 'item' : 'items'})`}
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold tabular-nums text-accent-foreground">
                  {wishlistCount > 99 ? '99+' : wishlistCount}
                </span>
              )}
            </Link>
          </Button>

          {isAdmin && (
            <Button variant="ghost" size="sm" asChild className="hidden lg:inline-flex text-xs text-accent">
              <Link to="/admin">Admin</Link>
            </Button>
          )}

          <Button variant="ghost" size="icon" asChild>
            <Link
              to={user ? '/profile' : '/login'}
              aria-label={user ? 'Open profile' : 'Account sign in'}
            >
              {user && initials ? (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                  {initials}
                </span>
              ) : (
                <User className="h-4 w-4" />
              )}
            </Link>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={openCart}
            aria-label={`Open shopping bag (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}
            className="relative"
          >
            <ShoppingBag className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold tabular-nums text-primary-foreground">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
