import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  clearGuestCart,
  clearUserCart,
  clampCartQuantity,
  fetchUserCart,
  getCartLineKey,
  mergeGuestCartIntoUserCart,
  readGuestCart,
  removeUserCartItem,
  updateUserCartQuantity,
  upsertUserCartItem,
  writeGuestCart,
  type CartItem,
} from '@/lib/api/cart';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalPaise: number;
  isLoading: boolean;
  isMerging: boolean;
  error: string | null;
  addItem: (item: CartItem) => Promise<void>;
  updateQuantity: (productId: string, variantId: string | null, quantity: number) => Promise<void>;
  removeItem: (productId: string, variantId: string | null) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isConfigured, isLoading: isAuthLoading } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => readGuestCart());
  const [isLoading, setIsLoading] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const syncedUserIdRef = useRef<string | null>(null);

  const syncForUser = useCallback(async (userId: string) => {
    setError(null);
    const hasGuestItems = readGuestCart().length > 0;
    setIsLoading(true);
    if (hasGuestItems) setIsMerging(true);

    try {
      const synced = hasGuestItems
        ? await mergeGuestCartIntoUserCart(userId)
        : await fetchUserCart(userId);
      setItems(synced);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync shopping bag.');
    } finally {
      setIsMerging(false);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!user || !isConfigured) {
      syncedUserIdRef.current = null;
      setItems(readGuestCart());
      setIsLoading(false);
      setIsMerging(false);
      return;
    }

    if (syncedUserIdRef.current === user.id) return;
    syncedUserIdRef.current = user.id;
    void syncForUser(user.id);
  }, [user, isConfigured, isAuthLoading, syncForUser]);

  const refreshCart = useCallback(async () => {
    if (!user || !isConfigured) {
      setItems(readGuestCart());
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      setItems(await fetchUserCart(user.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh shopping bag.');
    } finally {
      setIsLoading(false);
    }
  }, [user, isConfigured]);

  const addItem = useCallback(
    async (incoming: CartItem) => {
      setError(null);
      const safeIncoming: CartItem = {
        ...incoming,
        quantity: clampCartQuantity(incoming.quantity),
      };

      if (!user || !isConfigured) {
        setItems((prev) => {
          const key = getCartLineKey(safeIncoming.productId, safeIncoming.variantId);
          const idx = prev.findIndex(
            (item) => getCartLineKey(item.productId, item.variantId) === key,
          );
          const next =
            idx >= 0
              ? prev.map((item, i) =>
                  i === idx
                    ? { ...item, quantity: clampCartQuantity(item.quantity + safeIncoming.quantity) }
                    : item,
                )
              : [...prev, safeIncoming];
          writeGuestCart(next);
          return next;
        });
        return;
      }

      try {
        await upsertUserCartItem(
          user.id,
          safeIncoming.productId,
          safeIncoming.variantId,
          safeIncoming.quantity,
        );
        setItems(await fetchUserCart(user.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to add item to bag.');
        throw err;
      }
    },
    [user, isConfigured],
  );

  const updateQuantity = useCallback(
    async (productId: string, variantId: string | null, quantity: number) => {
      setError(null);
      if (quantity <= 0) {
        const key = getCartLineKey(productId, variantId);
        if (!user || !isConfigured) {
          setItems((prev) => {
            const next = prev.filter((item) => getCartLineKey(item.productId, item.variantId) !== key);
            writeGuestCart(next);
            return next;
          });
          return;
        }
        try {
          await removeUserCartItem(user.id, productId, variantId);
          setItems(await fetchUserCart(user.id));
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Unable to update item.');
          throw err;
        }
        return;
      }

      const clamped = clampCartQuantity(quantity);
      if (!user || !isConfigured) {
        const key = getCartLineKey(productId, variantId);
        setItems((prev) => {
          const next = prev.map((item) =>
            getCartLineKey(item.productId, item.variantId) === key
              ? { ...item, quantity: clamped }
              : item,
          );
          writeGuestCart(next);
          return next;
        });
        return;
      }

      try {
        await updateUserCartQuantity(user.id, productId, variantId, clamped);
        setItems(await fetchUserCart(user.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to update quantity.');
        throw err;
      }
    },
    [user, isConfigured],
  );

  const removeItem = useCallback(
    async (productId: string, variantId: string | null) => {
      setError(null);
      const key = getCartLineKey(productId, variantId);
      if (!user || !isConfigured) {
        setItems((prev) => {
          const next = prev.filter((item) => getCartLineKey(item.productId, item.variantId) !== key);
          writeGuestCart(next);
          return next;
        });
        return;
      }

      try {
        await removeUserCartItem(user.id, productId, variantId);
        setItems(await fetchUserCart(user.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to remove item.');
        throw err;
      }
    },
    [user, isConfigured],
  );

  const clearCart = useCallback(async () => {
    setError(null);
    if (!user || !isConfigured) {
      clearGuestCart();
      setItems([]);
      return;
    }

    try {
      await clearUserCart(user.id);
      setItems([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear bag.');
      throw err;
    }
  }, [user, isConfigured]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const subtotalPaise = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPricePaise * item.quantity, 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotalPaise,
      isLoading,
      isMerging,
      error,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCart,
    }),
    [
      items,
      itemCount,
      subtotalPaise,
      isLoading,
      isMerging,
      error,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
