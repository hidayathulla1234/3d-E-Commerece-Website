import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SEO } from '@/components/seo/SEO';
import { useAuth } from '@/components/providers/AuthProvider';
import { useCart } from '@/components/providers/CartProvider';
import { getCartLineKey, MAX_CART_ITEM_QTY } from '@/lib/api/cart';
import { formatINR } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

export function CartPage() {
  const { user } = useAuth();
  const {
    items,
    itemCount,
    subtotalPaise,
    isLoading,
    isMerging,
    error,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  return (
    <>
      <SEO title="Shopping Bag" path="/cart" noIndex />
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20 lg:px-8 space-y-8">
        <div className="flex flex-col justify-between gap-3 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
              Bag
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
              Shopping Bag
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isMerging
                ? 'Merging guest items into your account…'
                : `${itemCount} ${itemCount === 1 ? 'item' : 'items'} · ${
                    user ? 'Synced with your ATELIER account' : 'Saved locally (merges on sign-in)'
                  }`}
            </p>
          </div>
          {items.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => void clearCart()}>
              Clear Bag
            </Button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-xs text-danger"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-border bg-surface">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border-strong bg-surface-subtle/40 px-6 py-20 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-tertiary" strokeWidth={1.35} />
            <p className="mt-4 text-base font-medium text-foreground">
              Your shopping bag is empty
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Explore our catalog and add studio objects to review totals and checkout.
            </p>
            <Button asChild className="mt-6">
              <Link to="/shop">
                Explore Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <ul className="divide-y divide-border rounded-2xl border border-border bg-surface px-6 shadow-card lg:col-span-8">
              {items.map((item) => (
                <li
                  key={getCartLineKey(item.productId, item.variantId)}
                  className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <Link
                      to={`/product/${item.slug}`}
                      className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-subtle"
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ShoppingBag className="h-6 w-6 text-tertiary" strokeWidth={1.4} />
                      )}
                    </Link>
                    <div className="space-y-1">
                      <Link
                        to={`/product/${item.slug}`}
                        className="text-base font-semibold tracking-[-0.02em] text-foreground hover:text-accent"
                      >
                        {item.name}
                      </Link>
                      {item.variantName && (
                        <p className="text-xs text-muted-foreground">{item.variantName}</p>
                      )}
                      <p className="text-xs tabular-nums text-tertiary">
                        {formatINR(item.unitPricePaise)} each
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <div className="inline-flex items-center rounded-full border border-border bg-surface-subtle/60">
                      <button
                        type="button"
                        onClick={() =>
                          void updateQuantity(item.productId, item.variantId, item.quantity - 1)
                        }
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-7 text-center text-xs font-medium tabular-nums text-foreground">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= MAX_CART_ITEM_QTY}
                        onClick={() =>
                          void updateQuantity(item.productId, item.variantId, item.quantity + 1)
                        }
                        aria-label={`Increase quantity of ${item.name}`}
                        className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="min-w-24 text-right text-sm font-semibold tabular-nums text-foreground">
                      {formatINR(item.unitPricePaise * item.quantity)}
                    </span>

                    <button
                      type="button"
                      onClick={() => void removeItem(item.productId, item.variantId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-tertiary transition-colors hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="rounded-2xl border border-border bg-surface p-6 shadow-studio space-y-5 lg:col-span-4">
              <h2 className="text-lg font-semibold tracking-[-0.025em] text-foreground">
                Order Summary
              </h2>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatINR(subtotalPaise)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Estimated Tax (5%)</span>
                  <span className="tabular-nums text-foreground">
                    {formatINR(Math.floor(subtotalPaise * 0.05))}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span className="text-foreground">Total</span>
                  <span className="tabular-nums text-foreground">
                    {formatINR(subtotalPaise + Math.floor(subtotalPaise * 0.05))}
                  </span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Actual product price plus 5% estimated tax. Free shipping on all orders. Final
                totals and stock are verified on the server at checkout.
              </p>
              <div className="space-y-2.5">
                <Button asChild size="lg" className="w-full">
                  <Link to="/checkout">
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/shop">Continue Shopping</Link>
                </Button>
              </div>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
