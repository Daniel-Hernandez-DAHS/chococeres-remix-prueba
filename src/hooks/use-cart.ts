import { useEffect, useSyncExternalStore } from "react";

import type { Product } from "@/data/products";
import { MAX_QTY_PER_PRODUCT, type CartLine } from "@/lib/order";

/** Shared cart for every catalog page: lives across page changes and reloads (sessionStorage). */
type Item = { product: Product; quantity: number };
type State = Record<string, Item>;

const KEY = "chococeres-cart";
const EMPTY: State = {};
let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw) as State;
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function setCartQty(product: Product, qty: number) {
  const quantity = Math.max(0, Math.min(MAX_QTY_PER_PRODUCT, qty));
  const next = { ...state };
  if (quantity === 0) delete next[product.id];
  else next[product.id] = { product, quantity };
  state = next;
  emit();
}

export function removeFromCart(id: string) {
  const next = { ...state };
  delete next[id];
  state = next;
  emit();
}

export function useCart(currentProducts: Product[]) {
  const items = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => EMPTY,
  );
  useEffect(load, []);

  // Keep stored product info (price, name) in sync with what the store shows now.
  const fresh = new Map(currentProducts.map((p) => [p.id, p]));
  const lines: CartLine[] = Object.values(items).map(({ product, quantity }) => {
    const p = fresh.get(product.id) ?? product;
    return { product: p, quantity, subtotal: p.price * quantity };
  });
  const qtyOf = (id: string) => items[id]?.quantity ?? 0;
  return { lines, qtyOf };
}
