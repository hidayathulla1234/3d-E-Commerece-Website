import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import {
  createAdminCoupon,
  fetchAdminCoupons,
  fetchAdminCustomers,
  fetchAdminMessages,
  fetchAdminOrders,
  fetchAdminReviews,
  toggleAdminCoupon,
  updateAdminMessageStatus,
  updateAdminOrder,
  updateAdminReviewStatus,
  type ContactMessageRow,
  type CouponRow,
  type ProfileRow,
} from '@/lib/api/admin';
import { formatDate, formatINR } from '@/lib/format';
import type { Database } from '@/types/database';
import type { Review } from '@/types/domain';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type OrderStatus = Database['public']['Tables']['orders']['Row']['status'];

const ORDER_STATUSES: OrderStatus[] = [
  'pending_payment',
  'paid',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'payment_failed',
  'refunded',
];

export function AdminOrdersView() {
  const [orders, setOrders] = useState<
    Awaited<ReturnType<typeof fetchAdminOrders>>['orders']
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [carrierDraft, setCarrierDraft] = useState<Record<string, string>>({});
  const [awbDraft, setAwbDraft] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminOrders();
      setOrders(res.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleStatusUpdate = async (orderId: string, status: OrderStatus) => {
    setError(null);
    try {
      await updateAdminOrder({
        orderId,
        status,
        trackingCarrier: carrierDraft[orderId],
        trackingNumber: awbDraft[orderId],
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold tracking-[-0.025em]">Orders ({orders.length})</h2>
      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-xs text-danger">
          {error}
        </div>
      )}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          No customer orders placed yet.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-semibold tabular-nums text-foreground">
                    {ord.order_number}
                  </span>
                  <p className="text-xs text-muted-foreground">
                    {ord.customer_email_snapshot} · {formatDate(ord.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{ord.status.replace(/_/g, ' ')}</Badge>
                  <span className="font-semibold tabular-nums">{formatINR(ord.total_paise)}</span>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-4">
                <Input
                  placeholder={ord.tracking_carrier || 'Carrier (e.g. BlueDart)'}
                  value={carrierDraft[ord.id] ?? ord.tracking_carrier ?? ''}
                  onChange={(e) => setCarrierDraft((s) => ({ ...s, [ord.id]: e.target.value }))}
                  className="h-9 text-xs"
                />
                <Input
                  placeholder={ord.tracking_number || 'AWB / Tracking #'}
                  value={awbDraft[ord.id] ?? ord.tracking_number ?? ''}
                  onChange={(e) => setAwbDraft((s) => ({ ...s, [ord.id]: e.target.value }))}
                  className="h-9 text-xs"
                />
                <select
                  aria-label={`Status for ${ord.order_number}`}
                  defaultValue={ord.status}
                  onChange={(e) => void handleStatusUpdate(ord.id, e.target.value as OrderStatus)}
                  className="h-9 rounded-xl border border-border bg-surface px-3 text-xs sm:col-span-2"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminCustomersView() {
  const [customers, setCustomers] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminCustomers()
      .then(setCustomers)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold tracking-[-0.025em]">Customers ({customers.length})</h2>
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-subtle/50 text-xs text-tertiary">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">{c.full_name || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant={c.role === 'admin' ? 'accent' : 'secondary'}>{c.role}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-tertiary">{formatDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminCouponsView() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed_paise'>('percent');
  const [discountValue, setDiscountValue] = useState('15');
  const [minOrderRupees, setMinOrderRupees] = useState('2000');

  const load = async () => {
    setLoading(true);
    try {
      setCoupons(await fetchAdminCoupons());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length < 3) return;

    await createAdminCoupon({
      code: clean,
      description: `${discountType === 'percent' ? `${discountValue}% off` : `₹${discountValue} off`}`,
      discount_type: discountType,
      discount_value:
        discountType === 'percent'
          ? Math.min(100, Math.max(1, Number(discountValue)))
          : Math.max(100, Math.round(Number(discountValue) * 100)),
      min_order_paise: Math.max(0, Math.round(Number(minOrderRupees || '0') * 100)),
      is_active: true,
    });
    setCode('');
    await load();
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold tracking-[-0.025em]">Coupons</h2>

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-card sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-3 space-y-1">
          <Label htmlFor="cpn-code">Code</Label>
          <Input
            id="cpn-code"
            placeholder="STUDIO15"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="uppercase"
          />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <Label htmlFor="cpn-type">Type</Label>
          <select
            id="cpn-type"
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed_paise')}
            className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed_paise">Fixed (₹)</option>
          </select>
        </div>
        <div className="sm:col-span-2 space-y-1">
          <Label htmlFor="cpn-val">Value</Label>
          <Input
            id="cpn-val"
            type="number"
            min={1}
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <Label htmlFor="cpn-min">Min Order (₹)</Label>
          <Input
            id="cpn-min"
            type="number"
            min={0}
            value={minOrderRupees}
            onChange={(e) => setMinOrderRupees(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" className="w-full">
            Create
          </Button>
        </div>
      </form>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="divide-y divide-border rounded-2xl border border-border bg-surface shadow-card">
          {coupons.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold text-foreground">{c.code}</p>
                <p className="text-xs text-muted-foreground">
                  {c.description} · Used {c.used_count}
                  {c.usage_limit ? `/${c.usage_limit}` : ''}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void toggleAdminCoupon(c.id, !c.is_active).then(load)}
              >
                {c.is_active ? 'Active' : 'Disabled'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminReviewsView() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setReviews(await fetchAdminReviews());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold tracking-[-0.025em]">Reviews Moderation</h2>
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : reviews.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          No customer reviews submitted yet.
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={r.status === 'published' ? 'success' : 'secondary'}>
                    {r.status}
                  </Badge>
                  <span className="text-xs font-medium">{r.rating} / 5</span>
                </div>
                {r.title && <p className="font-semibold text-foreground">{r.title}</p>}
                <p className="text-sm text-muted-foreground">{r.comment}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void updateAdminReviewStatus(
                    r.id,
                    r.status === 'published' ? 'hidden' : 'published',
                  ).then(load)
                }
              >
                {r.status === 'published' ? 'Hide' : 'Publish'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminMessagesView() {
  const [messages, setMessages] = useState<ContactMessageRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setMessages(await fetchAdminMessages());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold tracking-[-0.025em]">Contact Inbox ({messages.length})</h2>
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : messages.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          No messages yet.
        </p>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-foreground">{m.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.name} ({m.email}) · {formatDate(m.created_at)}
                  </p>
                </div>
                <select
                  aria-label={`Status for ${m.subject}`}
                  value={m.status}
                  onChange={(e) =>
                    void updateAdminMessageStatus(
                      m.id,
                      e.target.value as 'new' | 'replied' | 'archived',
                    ).then(load)
                  }
                  className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs"
                >
                  <option value="new">New</option>
                  <option value="replied">Replied</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <p className="text-sm text-muted-foreground">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
