import { describe, expect, it } from "vitest";

import { itemsTotal, webOrderSchema } from "./orders";

describe("orders", () => {
  it("total is quantity times price for every item", () => {
    expect(itemsTotal([{ name: "A", quantity: 2, price: 30000 }, { name: "B", quantity: 1, price: 18000 }])).toBe(78000);
  });
  it("rejects a store order without products", () => {
    const r = webOrderSchema.safeParse({ name: "", phone: "3001234567", address: "Calle 10", references: "", date: "2026-12-04", time: "14:00", filling: "", giftNote: "", title: "x", items: [] });
    expect(r.success).toBe(false);
  });
});
