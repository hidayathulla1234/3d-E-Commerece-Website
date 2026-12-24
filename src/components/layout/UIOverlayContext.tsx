import { createContext, useContext, useState, type ReactNode } from 'react';

interface UIOverlayContextValue {
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  setSearchOpen: (open: boolean) => void;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  setCartOpen: (open: boolean) => void;
}

const UIOverlayContext = createContext<UIOverlayContextValue | null>(null);

export function UIOverlayProvider({ children }: { children: ReactNode }) {
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);

  return (
    <UIOverlayContext.Provider
      value={{
        isSearchOpen,
        openSearch: () => setSearchOpen(true),
        closeSearch: () => setSearchOpen(false),
        setSearchOpen,
        isCartOpen,
        openCart: () => setCartOpen(true),
        closeCart: () => setCartOpen(false),
        setCartOpen,
      }}
    >
      {children}
    </UIOverlayContext.Provider>
  );
}

export function useUIOverlay(): UIOverlayContextValue {
  const ctx = useContext(UIOverlayContext);
  if (!ctx) throw new Error('useUIOverlay must be used within UIOverlayProvider');
  return ctx;
}
