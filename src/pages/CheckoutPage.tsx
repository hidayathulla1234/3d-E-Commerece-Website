import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { useAuth } from '@/components/providers/AuthProvider';
import { useCart } from '@/components/providers/CartProvider';
import { useAddresses, useCreateAddress } from '@/hooks/queries/useProfile';
import { addressSchema } from '@/lib/schemas/auth';
import {
  cancelCheckoutOrderApi,
  createCheckoutOrderApi,
  fetchCheckoutConfig,
  loadRazorpayCheckoutScript,
  validateCouponApi,
  verifyCheckoutPaymentApi,
  type CheckoutConfigResponse,
  type CouponValidationResponse,
  type CreateOrderResponse,
} from '@/lib/api/commerce';
import { getCartLineKey } from '@/lib/api/cart';
import { formatINR } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { items, subtotalPaise, refreshCart } = useCart();
  const addressesQuery = useAddresses(user?.id);
  const createAddressMutation = useCreateAddress(user?.id);

  const [config, setConfig] = useState<CheckoutConfigResponse | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => crypto.randomUUID());

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResponse | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Payment / Order creation state
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [mockOrder, setMockOrder] = useState<CreateOrderResponse | null>(null);
  const [mockBusy, setMockBusy] = useState(false);

  // Inline Add Address dialog
  const [addrDialogOpen, setAddrDialogOpen] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'IN',
    isDefault: true,
  });
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});
  const [addrServerError, setAddrServerError] = useState<string | null>(null);

  useEffect(() => {
    fetchCheckoutConfig()
      .then(setConfig)
      .catch(() =>
        setConfig({
          paymentMode: 'mock',
          razorpayConfigured: false,
          mockAllowed: false,
          paymentsAvailable: false,
          keyId: null,
        }),
      );
  }, []);

  useEffect(() => {
    const list = addressesQuery.data ?? [];
    if (list.length > 0 && !selectedAddressId) {
      const def = list.find((a) => a.is_default) ?? list[0];
      setSelectedAddressId(def.id);
    }
  }, [addressesQuery.data, selectedAddressId]);

  const apiItems = useMemo(
    () =>
      items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    [items],
  );

  // Re-clear coupon preview if bag contents change
  useEffect(() => {
    setAppliedCoupon(null);
    setIdempotencyKey(crypto.randomUUID());
  }, [items.length, subtotalPaise]);

  const displaySubtotal = appliedCoupon?.subtotalPaise ?? subtotalPaise;
  const displayDiscount = appliedCoupon?.discountPaise ?? 0;
  const displayTax =
    appliedCoupon?.taxPaise ?? Math.floor(Math.max(0, displaySubtotal - displayDiscount) * 0.05);
  const displayShipping = 0;
  const displayTotal =
    appliedCoupon?.totalPaise ??
    Math.max(0, displaySubtotal - displayDiscount) + displayTax + displayShipping;

  const handleApplyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponError(null);
    setCouponLoading(true);
    try {
      const res = await validateCouponApi({ code, items: apiItems });
      setAppliedCoupon(res);
      setCouponInput(res.coupon?.code ?? code);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    setAddrServerError(null);
    const parsed = addressSchema.safeParse(addrForm);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? 'form');
        if (!next[key]) next[key] = issue.message;
      });
      setAddrErrors(next);
      return;
    }

    setAddrErrors({});
    try {
      const created = await createAddressMutation.mutateAsync({
        label: parsed.data.label,
        full_name: parsed.data.fullName,
        phone: parsed.data.phone,
        line1: parsed.data.line1,
        line2: parsed.data.line2 || null,
        city: parsed.data.city,
        state: parsed.data.state,
        postal_code: parsed.data.postalCode,
        country: parsed.data.country.toUpperCase(),
        is_default: parsed.data.isDefault,
      });
      setSelectedAddressId(created.id);
      setAddrDialogOpen(false);
    } catch (err) {
      setAddrServerError(err instanceof Error ? err.message : 'Unable to save address.');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setCheckoutError('Please select or add a shipping address.');
      return;
    }

    setCheckoutError(null);
    setSubmitting(true);

    try {
      const created = await createCheckoutOrderApi({
        addressId: selectedAddressId,
        items: apiItems,
        couponCode: appliedCoupon?.coupon?.code ?? null,
        idempotencyKey,
      });

      if (created.paymentMode === 'mock') {
        if (config?.mockAllowed === false) {
          setCheckoutError('Payments are not configured yet. Please try again later.');
          return;
        }
        setMockOrder(created);
        return;
      }

      if (!created.keyId) {
        setCheckoutError(
          'Razorpay mode is selected, but Razorpay keys are not configured yet.',
        );
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded) {
        setCheckoutError('Unable to load Razorpay Checkout script.');
        return;
      }

      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (opts: Record<string, unknown>) => {
            open: () => void;
            on: (event: string, cb: (resp: unknown) => void) => void;
          };
        }
      ).Razorpay;

      const rzp = new RazorpayCtor({
        key: created.keyId,
        amount: created.amountPaise,
        currency: created.currency,
        name: 'ATELIER',
        description: `Order ${created.orderNumber}`,
        order_id: created.providerOrderId,
        prefill: {
          name: profile?.full_name || '',
          email: user?.email || '',
          contact: profile?.phone || '',
        },
        theme: { color: '#1d1d1f' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await verifyCheckoutPaymentApi({
              orderId: created.orderId,
              providerOrderId: response.razorpay_order_id,
              providerPaymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            await refreshCart();
            navigate(`/order/success/${verified.orderNumber}`, { replace: true });
          } catch (err) {
            setCheckoutError(
              err instanceof Error ? err.message : 'Payment verification failed.',
            );
          }
        },
        modal: {
          ondismiss: async () => {
            await cancelCheckoutOrderApi({
              orderId: created.orderId,
              reason: 'cancelled',
              note: 'Customer dismissed Razorpay Checkout',
            });
            setIdempotencyKey(crypto.randomUUID());
            setCheckoutError('Payment was cancelled. Your bag is intact so you can retry.');
          },
        },
      });

      rzp.on('payment.failed', async () => {
        await cancelCheckoutOrderApi({
          orderId: created.orderId,
          reason: 'failed',
          note: 'Razorpay reported payment.failed',
        });
        setIdempotencyKey(crypto.randomUUID());
        setCheckoutError('Payment failed. Your stock reservation was released — please try again.');
      });

      rzp.open();
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMockAction = async (action: 'success' | 'fail' | 'cancel') => {
    if (!mockOrder) return;
    setMockBusy(true);
    setCheckoutError(null);

    try {
      if (action === 'success') {
        if (!mockOrder.mockPaymentToken) {
          throw new Error('Mock verification token missing.');
        }
        const verified = await verifyCheckoutPaymentApi({
          orderId: mockOrder.orderId,
          providerOrderId: mockOrder.providerOrderId,
          providerPaymentId: mockOrder.mockPaymentToken.providerPaymentId,
          signature: mockOrder.mockPaymentToken.signature,
        });
        await refreshCart();
        setMockOrder(null);
        navigate(`/order/success/${verified.orderNumber}`, { replace: true });
        return;
      }

      const released = await cancelCheckoutOrderApi({
        orderId: mockOrder.orderId,
        reason: action === 'fail' ? 'failed' : 'cancelled',
        note:
          action === 'fail'
            ? 'Mock test payment simulated failure'
            : 'Mock test payment cancelled by user',
      });
      setMockOrder(null);
      setIdempotencyKey(crypto.randomUUID());
      navigate(`/order/success/${released.orderNumber}`, { replace: true });
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Test payment action failed.');
      setMockOrder(null);
    } finally {
      setMockBusy(false);
    }
  };

  if (items.length === 0) {
    return (
      <>
        <SEO title="Checkout" path="/checkout" noIndex />
        <section className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
            Your bag is empty
          </h1>
          <p className="text-sm text-muted-foreground">
            Add objects to your shopping bag before proceeding to checkout.
          </p>
          <Button asChild>
            <Link to="/shop">Explore Shop</Link>
          </Button>
        </section>
      </>
    );
  }

  const razorpayMissingKeys =
    config?.paymentMode === 'razorpay' && !config.razorpayConfigured;
  const mockBlockedInProd =
    config?.paymentMode === 'mock' && config.mockAllowed === false;
  const paymentsBlocked =
    razorpayMissingKeys || mockBlockedInProd || config?.paymentsAvailable === false;

  return (
    <>
      <SEO title="Checkout" path="/checkout" noIndex />
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
              Secure Checkout
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
              Review &amp; Pay
            </h1>
          </div>
          <Badge variant={config?.paymentMode === 'razorpay' ? 'accent' : 'secondary'}>
            <ShieldCheck className="h-3.5 w-3.5" />
            {config?.paymentMode === 'razorpay'
              ? 'Razorpay Checkout'
              : 'Test Payment (Mock Mode)'}
          </Badge>
        </div>

        {mockBlockedInProd && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <strong>Payments not configured yet.</strong> Online checkout is disabled on
              this production site until Razorpay keys are configured on the server.
            </div>
          </div>
        )}

        {razorpayMissingKeys && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning-subtle px-5 py-4 text-sm text-foreground"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <strong>Razorpay mode is selected without API keys.</strong> Add{' '}
              <code className="rounded bg-surface px-1 py-0.5 text-xs">RAZORPAY_KEY_ID</code>,{' '}
              <code className="rounded bg-surface px-1 py-0.5 text-xs">RAZORPAY_KEY_SECRET</code>,
              and <code className="rounded bg-surface px-1 py-0.5 text-xs">VITE_RAZORPAY_KEY_ID</code>{' '}
              to <code className="rounded bg-surface px-1 py-0.5 text-xs">.env</code>, or set{' '}
              <code className="rounded bg-surface px-1 py-0.5 text-xs">PAYMENT_MODE=mock</code>.
            </div>
          </div>
        )}

        {checkoutError && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger"
          >
            {checkoutError}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Shipping Address + Coupon */}
          <div className="space-y-8 lg:col-span-7">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
                  1. Shipping Address
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAddrDialogOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Address
                </Button>
              </div>

              {addressesQuery.isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : addressesQuery.data && addressesQuery.data.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {addressesQuery.data.map((addr) => {
                    const selected = addr.id === selectedAddressId;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        aria-pressed={selected}
                        className={cn(
                          'flex flex-col items-start rounded-2xl border p-4 text-left transition-all',
                          selected
                            ? 'border-foreground bg-surface-subtle/60 ring-2 ring-ring/30'
                            : 'border-border bg-surface hover:border-border-strong',
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-foreground">
                            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                            {addr.label}
                          </span>
                          {addr.is_default && <Badge variant="accent">Default</Badge>}
                        </div>
                        <p className="mt-2 text-sm font-medium text-foreground">
                          {addr.full_name}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ''} · {addr.city}, {addr.state}{' '}
                          {addr.postal_code}
                        </p>
                        <p className="mt-1 text-[11px] tabular-nums text-tertiary">
                          {addr.phone}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border-strong bg-surface-subtle/40 p-6 text-center">
                  <p className="text-sm font-medium text-foreground">No saved addresses yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Add a delivery address to continue with checkout.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    className="mt-4"
                    onClick={() => setAddrDialogOpen(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Delivery Address
                  </Button>
                </div>
              )}
            </div>

            {/* Coupon Box */}
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-4">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
                2. Promo Code
              </h2>
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter code (e.g. WELCOME10)"
                    className="pl-10 uppercase"
                    aria-label="Coupon code"
                    disabled={Boolean(appliedCoupon)}
                  />
                </div>
                {appliedCoupon ? (
                  <Button type="button" variant="outline" onClick={handleRemoveCoupon}>
                    <X className="h-4 w-4" />
                    Remove
                  </Button>
                ) : (
                  <Button type="submit" variant="outline" disabled={couponLoading}>
                    {couponLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    Apply
                  </Button>
                )}
              </form>

              {couponError && <p className="text-xs text-danger">{couponError}</p>}
              {appliedCoupon?.coupon && (
                <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success-subtle px-3.5 py-2.5 text-xs text-success">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    <strong>{appliedCoupon.coupon.code}</strong> applied —{' '}
                    {appliedCoupon.coupon.description}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Server-Validated Summary */}
          <aside className="rounded-2xl border border-border bg-surface p-6 shadow-studio space-y-5 lg:col-span-5">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
              Order Summary
            </h2>

            <ul className="divide-y divide-border text-sm">
              {items.map((item) => (
                <li
                  key={getCartLineKey(item.productId, item.variantId)}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {item.name} × {item.quantity}
                    </p>
                    {item.variantName && (
                      <p className="text-xs text-muted-foreground">{item.variantName}</p>
                    )}
                  </div>
                  <span className="shrink-0 tabular-nums text-foreground">
                    {formatINR(item.unitPricePaise * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <Separator />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular-nums text-foreground">{formatINR(displaySubtotal)}</span>
              </div>
              {displayDiscount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Coupon discount</span>
                  <span className="tabular-nums">-{formatINR(displayDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Estimated Tax (5%)</span>
                <span className="tabular-nums text-foreground">{formatINR(displayTax)}</span>
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between text-base font-semibold">
              <span>Total</span>
              <span className="text-xl tabular-nums text-foreground">
                {formatINR(displayTotal)}
              </span>
            </div>

            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={submitting || !selectedAddressId || paymentsBlocked}
              onClick={() => void handlePlaceOrder()}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              {paymentsBlocked
                ? 'Payments Not Configured'
                : config?.paymentMode === 'razorpay'
                  ? 'Pay with Razorpay'
                  : 'Continue to Test Payment'}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-[11px] leading-relaxed text-tertiary">
              Prices, coupons, GST, and inventory reservations are computed strictly on the
              server before payment is initiated.
            </p>
          </aside>
        </div>
      </section>

      {/* Mock Test Payment Modal (PAYMENT_MODE=mock) */}
      <Dialog open={Boolean(mockOrder)} onOpenChange={() => {}}>
        <DialogContent className="max-w-md" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <Badge variant="secondary" className="w-fit">
              Test payment (Mock Mode)
            </Badge>
            <DialogTitle className="pt-1">Complete Test Payment</DialogTitle>
            <DialogDescription>
              Order <strong>{mockOrder?.orderNumber}</strong> · Stock is reserved for 20
              minutes. Choose an outcome to test the full server-side verification and
              database flow.
            </DialogDescription>
          </DialogHeader>

          {mockOrder && (
            <div className="space-y-4 pt-2">
              <div className="rounded-xl border border-border bg-surface-subtle/60 p-4 text-sm space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="tabular-nums">{formatINR(mockOrder.subtotalPaise)}</span>
                </div>
                {mockOrder.discountPaise > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatINR(mockOrder.discountPaise)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estimated Tax (5%)</span>
                  <span className="tabular-nums">{formatINR(mockOrder.taxPaise)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold text-foreground">
                  <span>Server-Verified Total</span>
                  <span className="tabular-nums">{formatINR(mockOrder.totalPaise)}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  disabled={mockBusy}
                  onClick={() => void handleMockAction('success')}
                >
                  {mockBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Pay Successfully
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={mockBusy}
                    onClick={() => void handleMockAction('fail')}
                  >
                    Fail Payment
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={mockBusy}
                    onClick={() => void handleMockAction('cancel')}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Inline Add Address Dialog */}
      <Dialog open={addrDialogOpen} onOpenChange={setAddrDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90svh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Shipping Address</DialogTitle>
            <DialogDescription>Saved directly to your account address book.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddAddress} className="mt-3 space-y-3.5" noValidate>
            {addrServerError && (
              <div className="rounded-xl border border-danger/30 bg-danger-subtle px-3.5 py-2.5 text-xs text-danger">
                {addrServerError}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="chk-addr-label">Label</Label>
                <Input
                  id="chk-addr-label"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm((s) => ({ ...s, label: e.target.value }))}
                />
                {addrErrors.label && <p className="text-xs text-danger">{addrErrors.label}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="chk-addr-phone">Phone</Label>
                <Input
                  id="chk-addr-phone"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm((s) => ({ ...s, phone: e.target.value }))}
                />
                {addrErrors.phone && <p className="text-xs text-danger">{addrErrors.phone}</p>}
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="chk-addr-name">Recipient name</Label>
              <Input
                id="chk-addr-name"
                value={addrForm.fullName}
                onChange={(e) => setAddrForm((s) => ({ ...s, fullName: e.target.value }))}
              />
              {addrErrors.fullName && <p className="text-xs text-danger">{addrErrors.fullName}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="chk-addr-line1">Address line 1</Label>
              <Input
                id="chk-addr-line1"
                value={addrForm.line1}
                onChange={(e) => setAddrForm((s) => ({ ...s, line1: e.target.value }))}
              />
              {addrErrors.line1 && <p className="text-xs text-danger">{addrErrors.line1}</p>}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="chk-addr-city">City</Label>
                <Input
                  id="chk-addr-city"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm((s) => ({ ...s, city: e.target.value }))}
                />
                {addrErrors.city && <p className="text-xs text-danger">{addrErrors.city}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="chk-addr-state">State</Label>
                <Input
                  id="chk-addr-state"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm((s) => ({ ...s, state: e.target.value }))}
                />
                {addrErrors.state && <p className="text-xs text-danger">{addrErrors.state}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="chk-addr-pin">PIN code</Label>
                <Input
                  id="chk-addr-pin"
                  maxLength={6}
                  value={addrForm.postalCode}
                  onChange={(e) => setAddrForm((s) => ({ ...s, postalCode: e.target.value }))}
                />
                {addrErrors.postalCode && (
                  <p className="text-xs text-danger">{addrErrors.postalCode}</p>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAddrDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createAddressMutation.isPending}>
                {createAddressMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Address
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
