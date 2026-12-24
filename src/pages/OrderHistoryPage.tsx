import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, Package } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { useAuth } from '@/components/providers/AuthProvider';
import { fetchMyOrders, type OrderWithDetails } from '@/lib/api/commerce';
import { formatDate, formatINR } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type OrderFilter = 'all' | 'active' | 'delivered' | 'cancelled';

function statusBadgeVariant(status: OrderWithDetails['status']) {
  if (status === 'paid' || status === 'delivered') return 'success' as const;
  if (status === 'cancelled' || status === 'payment_failed' || status === 'refunded') {
    return 'danger' as const;
  }
  return 'warning' as const;
}

export function OrderHistoryPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<OrderFilter>('all');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchMyOrders(user.id)
      .then(setOrders)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load orders.'))
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'delivered') return o.status === 'delivered';
    if (filter === 'cancelled') {
      return o.status === 'cancelled' || o.status === 'payment_failed' || o.status === 'refunded';
    }
    return (
      o.status === 'pending_payment' ||
      o.status === 'paid' ||
      o.status === 'processing' ||
      o.status === 'shipped' ||
      o.status === 'out_for_delivery'
    );
  });

  return (
    <>
      <SEO title="Order History" path="/orders" noIndex />
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 md:py-20 lg:px-8 space-y-8">
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
              Orders
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
              Order History
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'delivered', label: 'Delivered' },
                { id: 'cancelled', label: 'Cancelled / Failed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                  filter === tab.id
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-border bg-surface">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-20 text-center">
            <Package className="mx-auto h-8 w-8 text-tertiary" strokeWidth={1.35} />
            <p className="mt-4 text-base font-medium text-foreground">No orders found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Completed and pending studio orders appear here automatically.
            </p>
            <Button asChild className="mt-6">
              <Link to="/shop">Explore Shop</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold tabular-nums text-foreground">
                        {order.order_number}
                      </span>
                      <Badge variant={statusBadgeVariant(order.status)}>
                        {order.status.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Placed {formatDate(order.created_at)} · Payment:{' '}
                      {order.payment_status}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums text-foreground">
                      {formatINR(order.total_paise)}
                    </p>
                    <p className="text-xs text-tertiary tabular-nums">
                      {order.order_items.reduce((s, i) => s + i.quantity, 0)} items
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {order.order_items.map((item) => (
                    <span
                      key={item.id}
                      className="rounded-full border border-border bg-surface-subtle/60 px-3 py-1"
                    >
                      {item.product_name_snapshot}
                      {item.variant_name_snapshot ? ` (${item.variant_name_snapshot})` : ''} ×{' '}
                      {item.quantity}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/orders/${order.order_number}/track`}>
                      Track Order
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <Link to={`/order/success/${order.order_number}`}>View Receipt</Link>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
