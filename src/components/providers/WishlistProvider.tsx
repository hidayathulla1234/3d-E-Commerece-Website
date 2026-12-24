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
  addUserWishlistItem,
  mergeGuestWishlistIntoUser,
  readGuestWishlist,
  removeUserWishlistItem,
  writeGuestWishlist,
} from '@/lib/api/wishlist';

interface WishlistContextValue {
  productIds: string[];
  count: number;
  isLoading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<boolean>;
  removeWishlist: (productId: string) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, isConfigured, isLoading: isAuthLoading } = useAuth();
  const [productIds, setProductIds] = useState<string[]>(() => readGuestWishlist());
  const [isLoading, setIsLoading] = useState(false);
  const syncedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!user || !isConfigured) {
      syncedUserRef.current = null;
      setProductIds(readGuestWishlist());
      setIsLoading(false);
      return;
    }

    if (syncedUserRef.current === user.id) return;
    syncedUserRef.current = user.id;

    setIsLoading(true);
    mergeGuestWishlistIntoUser(user.id)
      .then((ids) => setProductIds(ids))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [user, isConfigured, isAuthLoading]);

  const idSet = useMemo(() => new Set(productIds), [productIds]);

  const isWishlisted = useCallback(
    (productId: string) => idSet.has(productId),
    [idSet],
  );

  const toggleWishlist = useCallback(
    async (productId: string): Promise<boolean> => {
      const currentlySaved = idSet.has(productId);
      const nextSaved = !currentlySaved;

      if (!user || !isConfigured) {
        setProductIds((prev) => {
          const next = nextSaved
            ? [productId, ...prev.filter((id) => id !== productId)]
            : prev.filter((id) => id !== productId);
          writeGuestWishlist(next);
          return next;
        });
        return nextSaved;
      }

      // Optimistic update
      setProductIds((prev) =>
        nextSaved
          ? [productId, ...prev.filter((id) => id !== productId)]
          : prev.filter((id) => id !== productId),
      );

      try {
        if (nextSaved) {
          await addUserWishlistItem(user.id, productId);
        } else {
          await removeUserWishlistItem(user.id, productId);
        }
        return nextSaved;
      } catch (err) {
        // Revert on failure
        setProductIds((prev) =>
          currentlySaved
            ? [productId, ...prev.filter((id) => id !== productId)]
            : prev.filter((id) => id !== productId),
        );
        throw err;
      }
    },
    [idSet, user, isConfigured],
  );

  const removeWishlist = useCallback(
    async (productId: string) => {
      if (!idSet.has(productId)) return;
      await toggleWishlist(productId);
    },
    [idSet, toggleWishlist],
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      productIds,
      count: productIds.length,
      isLoading,
      isWishlisted,
      toggleWishlist,
      removeWishlist,
    }),
    [productIds, isLoading, isWishlisted, toggleWishlist, removeWishlist],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
