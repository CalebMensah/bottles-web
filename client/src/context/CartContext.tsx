import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { ProductVariant } from '../types/product.types';

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  sizeLabel: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
  maxStock: number;
}

interface CartContextValue {
  items: CartItem[];
  addItem: (params: {
    productId: string;
    productName: string;
    variant: ProductVariant;
    imageUrl: string | null;
    quantity?: number;
  }) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = 'ptb-cart';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  function addItem({
    productId,
    productName,
    variant,
    imageUrl,
    quantity = 1,
  }: {
    productId: string;
    productName: string;
    variant: ProductVariant;
    imageUrl: string | null;
    quantity?: number;
  }) {
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, variant.stock_quantity);
        return prev.map((i) => (i.variantId === variant.id ? { ...i, quantity: nextQty } : i));
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          productId,
          productName,
          sizeLabel: variant.size_label,
          price: variant.price,
          quantity: Math.min(quantity, variant.stock_quantity),
          imageUrl,
          maxStock: variant.stock_quantity,
        },
      ];
    });
  }

  function updateQuantity(variantId: string, quantity: number) {
    setItems((prev) =>
      prev
        .map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(Math.max(1, quantity), i.maxStock) } : i))
        .filter((i) => i.quantity > 0)
    );
  }

  function removeItem(variantId: string) {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }

  function clearCart() {
    setItems([]);
  }

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, updateQuantity, removeItem, clearCart, totalItems, totalPrice }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}