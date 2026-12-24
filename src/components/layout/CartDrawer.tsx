import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useCart } from '@/components/providers/CartProvider';
import { getCartLineKey } from '@/lib/api/cart';
import { formatINR } from '@/lib/format';
import { useUIOverlay } from './UIOverlayContext';

export function CartDrawer() {
  const { isCartOpen, setCartOpen, closeCart } = useUIOverlay();
  const { user } = useAuth();
  const { items, itemCount, subtotalPaise, isLoading, isMerging, error, updateQuantity, removeItem } =
    useCart();

  return (
    <Sheet open={isCartOpen} onOpenChange={setCartOpen}>
      <SheetContent side="right" className="justify-between">
        <div className="flex min-h-0 flex-1 flex-col">
          <SheetHeader>
            <SheetTitle>Your Bag</SheetTitle>
            <SheetDescription>
              {isMerging
                ? 'Merging guest items into your account bag…'
                : `${itemCount} ${itemCount === 1 ? 'item' : 'items'} · ${
                    user ? 'Synced with your account' : 'Saved locally (merges on sign-in)'
                  }`}
            </SheetDescription>
          </SheetHeader>

          {error && (
            <div
              role="alert"
              className="mx-6 mt-4 rounded-xl border border-danger/30 bg-danger-subtle px-3.5 py-2.5 text-xs text-danger"
            >
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-1 items-center justify-center py-20">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading bag" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-subtle text-muted-foreground">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <p className="text-base font-medium tracking-[-0.01em] text-foreground">
                Your bag is currently empty
              </p>
              <p className="mt-1.5 max-w-[260px] text-sm text-muted-foreground">
                Explore our sculptural studio collection and save pieces for checkout.
              </p>
              <Button asChild className="mt-6" onClick={closeCart}>
                <Link to="/shop">
                  Explore Shop
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="flex-1 divide-y divide-border overflow-y-auto px-6 py-2">
              {items.map((item) => (
                <li
                  key={getCartLineKey(item.productId, item.variantId)}
                  className="flex gap-3.5 py-4"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-subtle">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ShoppingBag className="h-5 w-5 text-tertiary" strokeWidth={1.4} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="truncate text-sm font-medium text-foreground hover:underline"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => void removeItem(item.productId, item.variantId)}
                        aria-label={`Remove ${item.name}`}
                        className="text-tertiary transition-colors hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {item.variantName && (
                      <p className="text-xs text-muted-foreground">{item.variantName}</p>
                    )}
                    <div className="flex items-center justify-between pt-1.5">
                      <div className="inline-flex items-center rounded-full border border-border bg-surface-subtle/60">
                        <button
                          type="button"
                          onClick={() =>
                            void updateQuantity(item.productId, item.variantId, item.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-medium tabular-nums text-foreground">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void updateQuantity(item.productId, item.variantId, item.quantity + 1)
                          }
                          aria-label={`Increase quantity of ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-medium tabular-nums text-foreground">
                        {formatINR(item.unitPricePaise * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-border bg-surface-subtle/50 px-6 py-5 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatINR(subtotalPaise)}
            </span>
          </div>
          {items.length > 0 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Estimated Tax (5%)</span>
              <span className="tabular-nums text-foreground">
                {formatINR(Math.floor(subtotalPaise * 0.05))}
              </span>
            </div>
          )}
          <p className="text-[11px] text-tertiary">
            Actual product price plus 5% estimated tax. Free shipping on all orders.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="outline" className="w-full" onClick={closeCart}>
              <Link to="/cart">Open bag</Link>
            </Button>
            <Button asChild className="w-full" onClick={closeCart}>
              <Link to="/checkout">Checkout</Link>
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
