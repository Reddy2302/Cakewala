import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartItemLocal, Product } from '../types';

interface CartContextValue {
  items: CartItemLocal[];
  wishlistIds: string[];
  compareList: Product[];
  recentlyViewed: Product[];
  subtotal: number;
  totalCount: number;
  addItem: (item: Omit<CartItemLocal, 'id'>) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  toggleCompare: (product: Product) => void;
  trackViewed: (product: Product) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItemLocal[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('mc_cart') || '[]');
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('mc_wishlist') || '[]');
    } catch {
      return [];
    }
  });

  const [compareList, setCompareList] = useState<Product[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('mc_recent') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('mc_cart', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('mc_wishlist', JSON.stringify(wishlistIds));
  }, [wishlistIds]);

  const addItem = (item: Omit<CartItemLocal, 'id'>) => {
    setItems((prev) => {
      if (!item.customCake) {
        const existing = prev.find(
          (i) => !i.customCake && i.productId === item.productId && i.variantId === item.variantId
        );
        if (existing) {
          return prev.map((i) =>
            i.id === existing.id ? { ...i, quantity: i.quantity + item.quantity } : i
          );
        }
      }
      return [...prev, { ...item, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }];
    });
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) return removeItem(id);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity } : i)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => setItems([]);

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const toggleCompare = (product: Product) => {
    setCompareList((prev) => {
      if (prev.some((p) => p.id === product.id)) return prev.filter((p) => p.id !== product.id);
      if (prev.length >= 3) return [...prev.slice(1), product];
      return [...prev, product];
    });
  };

  const trackViewed = (product: Product) => {
    setRecentlyViewed((prev) => {
      const next = [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 6);
      localStorage.setItem('mc_recent', JSON.stringify(next));
      return next;
    });
  };

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        compareList,
        recentlyViewed,
        subtotal,
        totalCount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        toggleWishlist,
        toggleCompare,
        trackViewed,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
