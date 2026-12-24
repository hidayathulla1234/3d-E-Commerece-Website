import { Link } from 'react-router-dom';
import { BrandMark } from './Navbar';
import { Separator } from '@/components/ui/separator';

const FOOTER_COLUMNS = [
  {
    heading: 'Explore',
    links: [
      { label: 'Shop All', to: '/shop' },
      { label: 'Categories', to: '/categories' },
      { label: 'Search', to: '/search' },
      { label: 'Wishlist', to: '/wishlist' },
    ],
  },
  {
    heading: 'Support',
    links: [
      { label: 'Track Order', to: '/track-order' },
      { label: 'FAQ', to: '/faq' },
      { label: 'Contact', to: '/contact' },
      { label: 'Order History', to: '/orders' },
    ],
  },
  {
    heading: 'Account',
    links: [
      { label: 'Sign In', to: '/login' },
      { label: 'Create Account', to: '/register' },
      { label: 'Profile', to: '/profile' },
      { label: 'Admin Portal', to: '/admin' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About & Credits', to: '/about' },
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Sale', to: '/terms' },
    ],
  },
] as const;

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-surface-subtle/40">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" aria-label="ATELIER Home">
              <BrandMark />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Minimal industrial design objects — seating, studio lighting, architectural
              footwear, and everyday essentials inspected in real-time 3D.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              INR (₹) · Secured by Razorpay (Test Mode)
            </div>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading} className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-foreground">
                {col.heading}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <Separator className="my-10" />

        <div className="flex flex-col gap-3 text-xs text-tertiary sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} ATELIER Studio. Built with React Three Fiber, Supabase & Netlify.</p>
          <p>
            3D assets sourced from{' '}
            <Link to="/about#credits" className="underline underline-offset-4 hover:text-foreground">
              CC0 & CC BY 4.0 collections
            </Link>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
