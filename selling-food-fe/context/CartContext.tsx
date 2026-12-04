'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Food } from '@/lib/api';

export interface CartItem {
  food: Food;
  quantity: number;
}

interface CartCtx {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  addItem: (food: Food, qty?: number) => void;
  updateQty: (foodId: number, qty: number) => void;
  removeItem: (foodId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartCtx>({
  items: [],
  totalItems: 0,
  totalPrice: 0,
  addItem: () => {},
  updateQty: () => {},
  removeItem: () => {},
  clearCart: () => {},
});

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('cart');
      if (stored) {
        setItems(JSON.parse(stored));
      }
    } catch {
      localStorage.removeItem('cart');
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem('cart', JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = (food: Food, qty = 1) => {
    if (food.stock <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.food.id === food.id);
      if (existing) {
        const nextQty = Math.min(food.stock, existing.quantity + qty);
        return prev.map((i) =>
          i.food.id === food.id ? { ...i, food, quantity: nextQty } : i,
        );
      }
      return [...prev, { food, quantity: Math.min(food.stock, qty) }];
    });
  };

  const updateQty = (foodId: number, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.food.id !== foodId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.food.id === foodId
          ? { ...i, quantity: Math.min(i.food.stock, qty) }
          : i,
      ),
    );
  };

  const removeItem = (foodId: number) => {
    setItems((prev) => prev.filter((i) => i.food.id !== foodId));
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.food.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        totalPrice,
        addItem,
        updateQty,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
