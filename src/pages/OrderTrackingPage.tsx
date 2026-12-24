import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, PackageCheck, Search, Truck } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { useAuth } from '@/components/providers/AuthProvider';
import { trackOrderApi, type TrackOrderResponse } from '@/lib/api/commerce';
import { formatDate, formatINR } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

export function OrderTrackingPage() {
  const { orderNumber: routeOrderNumber } = useParams();
  const { user } = useAuth();

  const [orderNumber, setOrderNumber] = useState(routeOrderNumber ?? '');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackOrderResponse | null>(null);

  const runLookup = async (targetOrder: string, targetEmail?: string) => {
    setError(null);
    setLoading(true);
    try {
      const data = await trackOrderApi({
        orderNumber: targetOrder.trim(),
        email: targetEmail?.trim() || undefined,
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Unable to find order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeOrderNumber && user) {
      void runLookup(routeOrderNumber);
    }
  }, [routeOrderNumber, user]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim()) {
      setError('Enter your order number.');
      return;
    }
    void runLookup(orderNumber, email);
  };

  return (
    <>
      <SEO
        title={routeOrderNumber ? `Track ${routeOrderNumber}` : 'Track Order'}
        path="/track-order"
        description="Follow live order milestones, payment verification, and carrier tracking."
      />
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20 lg:px-8 space-y-10">
        <div className="max-w-xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            Fulfillment
          </p>
          <h1 className="text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
            Track Your Order
          </h1>
          <p className="text-sm text-muted-foreground">
            {user
              ? 'Enter an order number below (or open any order from Order History).'
              : 'Enter your order number and checkout email address to view live milestones.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card sm:grid-cols-12 sm:items-end"
          noValidate
        >
          <div className={user ? 'sm:col-span-9 space-y-1.5' : 'sm:col-span-5 space-y-1.5'}>
            <Label htmlFor="track-order-num">Order number</Label>
            <Input
              id="track-order-num"
              placeholder="ATEL-2026-001001"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
            />
          </div>
          {!user && (
            <div className="sm:col-span-4 space-y-1.5">
              <Label htmlFor="track-email">Checkout email</Label>
              <Input
                id="track-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}
          <div className="sm:col-span-3">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Track
            </Button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-studio space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-tertiary">Order</p>
                  <h2 className="text-xl font-semibold tabular-nums text-foreground">
                    {result.order.order_number}
                  </h2>
                </div>
                <Badge variant={result.order.status === 'paid' || result.order.status === 'delivered' ? 'success' : 'secondary'}>
                  {result.order.status.replace(/_/g, ' ')}
                </Badge>
              </div>

              {(result.order.tracking_carrier || result.order.tracking_number) && (
                <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-subtle/60 px-4 py-3 text-xs">
                  <Truck className="h-4 w-4 text-accent" />
                  <span>
                    Carrier: <strong>{result.order.tracking_carrier || 'Assigned'}</strong> ·
                    AWB: <strong className="tabular-nums">{result.order.tracking_number}</strong>
                  </span>
                </div>
              )}

              <Separator />

              <div>
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
                  Status Timeline
                </p>
                <ol className="space-y-4">
                  {result.history.map((entry, idx) => (
                    <li key={entry.id} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-accent">
                        {idx === result.history.length - 1 ? (
                          <PackageCheck className="h-3.5 w-3.5" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div className="flex-1 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium capitalize text-foreground">
                            {entry.status.replace(/_/g, ' ')}
                          </span>
                          <span className="text-xs text-tertiary">
                            {formatDate(entry.created_at)}
                          </span>
                        </div>
                        {entry.note && (
                          <p className="text-xs text-muted-foreground">{entry.note}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <Separator />

              <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
                <span className="text-muted-foreground">
                  Destination: {result.order.shipping_summary.city},{' '}
                  {result.order.shipping_summary.state}{' '}
                  {result.order.shipping_summary.postal_code}
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  Total: {formatINR(result.order.total_paise)}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
