"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  priceInr: number;
  imageUrl?: string | null;
  quantity: number;
}

interface CustomerCartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalInr: number;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "packntry_customer_cart_v1";
const listeners = new Set<() => void>();
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;

function readCartFromStorage(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_CART;
      return EMPTY_CART;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      cachedItems = EMPTY_CART;
      return EMPTY_CART;
    }
    cachedItems = parsed.filter(
      (i): i is CartItem =>
        Boolean(i) &&
        typeof i === "object" &&
        typeof (i as CartItem).productId === "string" &&
        typeof (i as CartItem).quantity === "number" &&
        (i as CartItem).quantity > 0
    );
    return cachedItems;
  } catch {
    cachedItems = EMPTY_CART;
    return EMPTY_CART;
  }
}

function writeCartToStorage(next: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedItems = next;
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // ignore storage quota errors
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = null;
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

const CustomerCartContext = createContext<CustomerCartContextValue | null>(null);

export function CustomerCartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, readCartFromStorage, () => EMPTY_CART);

  const addItem = useCallback((item: Omit<CartItem, "quantity">, qty = 1) => {
    const prev = readCartFromStorage();
    const existing = prev.find((i) => i.productId === item.productId);
    const next = existing
      ? prev.map((i) =>
          i.productId === item.productId ? { ...i, quantity: Math.min(1000, i.quantity + qty) } : i
        )
      : [...prev, { ...item, quantity: Math.max(1, qty) }];
    writeCartToStorage(next);
  }, []);

  const updateQty = useCallback((productId: string, quantity: number) => {
    const prev = readCartFromStorage();
    const next =
      quantity <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.map((i) =>
            i.productId === productId ? { ...i, quantity: Math.min(1000, quantity) } : i
          );
    writeCartToStorage(next);
  }, []);

  const removeItem = useCallback((productId: string) => {
    const prev = readCartFromStorage();
    writeCartToStorage(prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    writeCartToStorage([]);
  }, []);

  const value = useMemo<CustomerCartContextValue>(() => {
    const itemCount = items.reduce((acc, i) => acc + i.quantity, 0);
    const subtotalInr = items.reduce((acc, i) => acc + i.priceInr * i.quantity, 0);
    return { items, itemCount, subtotalInr, addItem, updateQty, removeItem, clearCart };
  }, [items, addItem, updateQty, removeItem, clearCart]);

  return <CustomerCartContext.Provider value={value}>{children}</CustomerCartContext.Provider>;
}

export function useCustomerCart(): CustomerCartContextValue {
  const ctx = useContext(CustomerCartContext);
  if (!ctx) {
    throw new Error("useCustomerCart must be used within CustomerCartProvider");
  }
  return ctx;
}
