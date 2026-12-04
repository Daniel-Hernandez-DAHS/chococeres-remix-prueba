import { describe, expect, it } from "vitest";

import { itemsTotal, priceWebItems, webOrderSchema } from "./orders";

const products = [{ id: "caja", name: "Caja", price: 30000, active: true, topping_ids: ["oreo"], phrase_enabled: true, phrase_max_length: 12 }];
const toppings = [{ id: "oreo", name: "Oreo", price: 2000, active: true }, { id: "mani", name: "Maní", price: 1000, active: true }];

describe("orders", () => {
  it("total is quantity times price for every item", () => {
    expect(itemsTotal([{ name: "A", quantity: 2, price: 30000 }, { name: "B", quantity: 1, price: 18000 }])).toBe(78000);
  });
  it("rejects a store order without products", () => {
    const r = webOrderSchema.safeParse({ name: "Ana", phone: "3001234567", address: "Calle 10", references: "", date: "2026-12-04", giftNote: "", title: "x", items: [] });
    expect(r.success).toBe(false);
  });
  it("server price is product + topping from the database, ignoring the browser", () => {
    const items = priceWebItems([{ productId: "caja", toppingId: "oreo", phrase: "Te amo", quantity: 2 }], products, toppings);
    expect(itemsTotal(items)).toBe(64000);
    expect(items[0]?.name).toBe('Caja + Oreo · Frase: "Te amo"');
  });
  it("accepts a phrase with exactly the product's 12-character limit", () => {
    const items = priceWebItems([{ productId: "caja", phrase: "123456789012", quantity: 1 }], products, toppings);
    expect(items[0]?.name).toBe('Caja · Frase: "123456789012"');
  });
  it("rejects a 13-character phrase when the product allows 12", () => {
    expect(() => priceWebItems([{ productId: "caja", phrase: "1234567890123", quantity: 1 }], products, toppings)).toThrow("La frase supera el límite del producto");
  });
  it("rejects a topping not enabled for the product", () => {
    expect(() => priceWebItems([{ productId: "caja", toppingId: "mani", quantity: 1 }], products, toppings)).toThrow();
  });
  it("rejects an unknown product", () => {
    expect(() => priceWebItems([{ productId: "nope", quantity: 1 }], products, toppings)).toThrow();
  });
});
