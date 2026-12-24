import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { useAuth } from '@/components/providers/AuthProvider';
import { fetchOrderByNumber, type OrderWithDetails } from '@/lib/api/commerce';
import { formatDate, formatINR } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

export function PaymentSuccessPage() {
  const { orderNumber } = useParams();
  const { user, isLoading: authLoading } = useAuth();
  const [order, setOrder] = useState<OrderWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !orderNumber) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchOrderByNumber(orderNumber, user.id)
      .then((data) => setOrder(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load order.'))
      .finally(() => setLoading(false));
  }, [orderNumber, user, authLoading]);

  if (loading || authLoading) {
    return (
      <div className="flex min-h-[55svh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <SEO title="Order Status" path="/order/success" noIndex />
        <section className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">Sign in to view receipt</h1>
          <p className="text-sm text-muted-foreground">
            Your order receipt is protected by your account. Sign in to view full details.
          </p>
          <Button asChild>
            <Link to="/login">Sign In</Link>
          </Button>
        </section>
      </>
    );
  }

  if (error || !order) {
    return (
      <>
        <SEO title="Order Not Found" path="/order/success" noIndex />
        <section className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
          <AlertCircle className="mx-auto h-8 w-8 text-warning" />
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">Order not found</h1>
          <p className="text-sm text-muted-foreground">
            {error || `We could not find order ${orderNumber}.`}
          </p>
          <Button asChild variant="outline">
            <Link to="/orders">View Order History</Link>
          </Button>
        </section>
      </>
    );
  }

  const isPaid =
    order.status === 'paid' ||
    order.status === 'processing' ||
    order.status === 'shipped' ||
    order.status === 'out_for_delivery' ||
    order.status === 'delivered';
  const isFailed = order.status === 'payment_failed' || order.status === 'cancelled';

  const addr = (order.shipping_address_snapshot as Record<string, string>) ?? {};

  return (
    <>
      <SEO title={`Order ${order.order_number}`} path={`/order/success/${order.order_number}`} noIndex />
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20 lg:px-8 space-y-8">
        <div className="rounded-[2rem] border border-border bg-surface p-8 text-center shadow-studio space-y-4">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
              isPaid
                ? 'bg-success-subtle text-success'
                : isFailed
                  ? 'bg-danger-subtle text-danger'
                  : 'bg-warning-subtle text-warning'
            }`}
          >
            {isPaid ? (
              <CheckCircle2 className="h-7 w-7" />
            ) : isFailed ? (
              <XCircle className="h-7 w-7" />
            ) : (
              <Clock className="h-7 w-7" />
            )}
          </div>

          <Badge variant={isPaid ? 'success' : isFailed ? 'danger' : 'warning'}>
            {order.status.replace(/_/g, ' ')}
          </Badge>

          <h1 className="text-3xl font-semibold tracking-[-0.035em] text-foreground">
            {isPaid
              ? 'Order Confirmed'
              : order.status === 'payment_failed'
                ? 'Payment Failed'
                : order.status === 'cancelled'
                  ? 'Payment Cancelled'
                  : 'Awaiting Confirmation'}
          </h1>

          <p className="text-sm text-muted-foreground">
            Order <strong className="text-foreground tabular-nums">{order.order_number}</strong> ·{' '}
            {formatDate(order.created_at)}
          </p>

          {isFailed && (
            <p className="mx-auto max-w-md text-xs text-muted-foreground">
              Reserved stock and any applied coupon were released cleanly. Your shopping bag
              remains intact if you would like to retry checkout.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isPaid ? (
              <Button asChild>
                <Link to={`/orders/${order.order_number}/track`}>
                  Track Order
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button asChild>
                <Link to="/checkout">
                  Retry Checkout
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link to="/orders">Order History</Link>
            </Button>
          </div>
        </div>

        {/* Receipt Details */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-5">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">
            Items &amp; Breakdown
          </h2>

          <ul className="divide-y divide-border text-sm">
            {order.order_items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="font-medium text-foreground">
                    {item.product_name_snapshot} × {item.quantity}
                  </p>
                  {item.variant_name_snapshot && (
                    <p className="text-xs text-muted-foreground">
                      {item.variant_name_snapshot} · {item.sku_snapshot}
                    </p>
                  )}
                </div>
                <span className="font-medium tabular-nums text-foreground">
                  {formatINR(item.line_total_paise)}
                </span>
              </li>
            ))}
          </ul>

          <Separator />

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatINR(order.subtotal_paise)}</span>
            </div>
            {order.discount_paise > 0 && (
              <div className="flex justify-between text-success">
                <span>Discount ({order.coupon_code_snapshot})</span>
                <span className="tabular-nums">-{formatINR(order.discount_paise)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">GST</span>
              <span className="tabular-nums">{formatINR(order.tax_paise)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className="tabular-nums">
                {order.shipping_paise === 0 ? 'Free' : formatINR(order.shipping_paise)}
              </span>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold text-foreground">
              <span>Total</span>
              <span className="tabular-nums">{formatINR(order.total_paise)}</span>
            </div>
          </div>

          {addr.full_name && (
            <>
              <Separator />
              <div className="text-xs text-muted-foreground space-y-1">
                <p className="font-semibold uppercase tracking-[0.1em] text-tertiary">
                  Shipping To
                </p>
                <p className="text-sm font-medium text-foreground">{addr.full_name}</p>
                <p>
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state}{' '}
                  {addr.postal_code}
                </p>
                <p className="tabular-nums">{addr.phone}</p>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
