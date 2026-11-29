import { useEffect, useSyncExternalStore } from "react";

import type { Product } from "@/data/products";
import { MAX_QTY_PER_PRODUCT, type CartLine, type Topping, unitPrice } from "@/lib/order";

/** Shared cart for every catalog page: lives across page changes and reloads (sessionStorage).
 *  One line per product + topping combination. */
type Item = { product: Product; topping?: Topping; phrase?: string; quantity: number };
type State = Record<string, Item>;

const KEY = "chococeres-cart-v2";
const EMPTY: State = {};
let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

export const lineKey = (productId: string, toppingId?: string, phrase?: string) =>
  [productId, toppingId ?? "", phrase ?? ""].join("::").replace(/(::)+$/, "");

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

export function setLineQty(product: Product, topping: Topping | undefined, qty: number, phrase?: string) {
  const key = lineKey(product.id, topping?.id, phrase);
  const quantity = Math.max(0, Math.min(MAX_QTY_PER_PRODUCT, qty));
  const next = { ...state };
  if (quantity === 0) delete next[key];
  else {
    const item: Item = { product, quantity };
    if (topping) item.topping = topping;
    if (phrase) item.phrase = phrase;
    next[key] = item;
  }
  state = next;
  emit();
}

export function addToCart(product: Product, topping?: Topping, phrase?: string, qty = 1) {
  const current = state[lineKey(product.id, topping?.id, phrase)]?.quantity ?? 0;
  setLineQty(product, topping, current + qty, phrase);
}

export function removeFromCart(key: string) {
  const next = { ...state };
  delete next[key];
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
  const lines: CartLine[] = Object.entries(items).map(([key, { product, topping, phrase, quantity }]) => {
    const p = fresh.get(product.id) ?? product;
    const line: CartLine = { key, product: p, quantity, subtotal: unitPrice(p, topping) * quantity };
    if (topping) line.topping = topping;
    if (phrase) line.phrase = phrase;
    return line;
  });
  const qtyOf = (productId: string) =>
    Object.values(items).reduce((s, i) => (i.product.id === productId ? s + i.quantity : s), 0);
  return { lines, qtyOf };
}
