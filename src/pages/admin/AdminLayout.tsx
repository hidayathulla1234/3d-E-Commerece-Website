import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  FolderTree,
  Inbox,
  MessageSquare,
  Package,
  ShoppingBag,
  Tag,
  Truck,
  Users,
} from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', end: true, icon: BarChart3 },
  { label: 'Products', to: '/admin/products', icon: ShoppingBag },
  { label: 'Categories', to: '/admin/categories', icon: FolderTree },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { label: 'Orders', to: '/admin/orders', icon: Package },
  { label: 'Shipping', to: '/admin/shipping', icon: Truck },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Coupons', to: '/admin/coupons', icon: Tag },
  { label: 'Reviews', to: '/admin/reviews', icon: MessageSquare },
  { label: 'Messages', to: '/admin/messages', icon: Inbox },
] as const;

export function AdminLayout() {
  return (
    <>
      <SEO title="Admin Dashboard" path="/admin" noIndex />
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
              Operations
            </p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.035em] text-foreground">
              ATELIER Admin
            </h1>
          </div>
          <Badge variant="accent">Server-Verified Admin Role</Badge>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <nav
            aria-label="Admin sections"
            className="flex gap-1.5 overflow-x-auto pb-2 lg:col-span-3 lg:flex-col lg:pb-0"
          >
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={'end' in item ? item.end : false}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-foreground text-background shadow-sm'
                        : 'text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <main className="min-w-0 lg:col-span-9">
            <Outlet />
          </main>
        </div>
      </section>
    </>
  );
}
