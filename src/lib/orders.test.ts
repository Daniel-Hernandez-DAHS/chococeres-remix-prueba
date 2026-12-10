import { describe, expect, it } from "vitest";

import {
  createWebOrderSchema,
  earliestWebDeliveryDate,
  itemsTotal,
  priceWebItems,
  webOrderSchema,
} from "./orders";

const products = [
  {
    id: "caja",
    name: "Caja",
    price: 30000,
    active: true,
    topping_ids: ["oreo"],
    phrase_enabled: true,
    phrase_max_length: 12,
  },
];
const toppings = [
  { id: "oreo", name: "Oreo", price: 2000, active: true },
  { id: "mani", name: "Maní", price: 1000, active: true },
];

describe("orders", () => {
  it("total is quantity times price for every item", () => {
    expect(
      itemsTotal([
        { name: "A", quantity: 2, price: 30000 },
        { name: "B", quantity: 1, price: 18000 },
      ]),
    ).toBe(78000);
  });
  it("rejects a store order without products", () => {
    const r = webOrderSchema.safeParse({
      name: "Ana",
      phone: "3001234567",
      address: "Calle 10",
      references: "",
      date: "2026-12-04",
      giftNote: "",
      title: "x",
      items: [],
    });
    expect(r.success).toBe(false);
  });
  it("server price is product + topping from the database, ignoring the browser", () => {
    const items = priceWebItems(
      [{ productId: "caja", toppingId: "oreo", phrase: "Te amo", quantity: 2 }],
      products,
      toppings,
    );
    expect(itemsTotal(items)).toBe(64000);
    expect(items[0]?.name).toBe('Caja + Oreo · Frase: "Te amo"');
  });
  it("accepts a phrase with exactly the product's 12-character limit", () => {
    const items = priceWebItems(
      [{ productId: "caja", phrase: "123456789012", quantity: 1 }],
      products,
      toppings,
    );
    expect(items[0]?.name).toBe('Caja · Frase: "123456789012"');
  });
  it("rejects a 13-character phrase when the product allows 12", () => {
    expect(() =>
      priceWebItems(
        [{ productId: "caja", phrase: "1234567890123", quantity: 1 }],
        products,
        toppings,
      ),
    ).toThrow("La frase supera el límite del producto");
  });
  it("rejects a topping not enabled for the product", () => {
    expect(() =>
      priceWebItems([{ productId: "caja", toppingId: "mani", quantity: 1 }], products, toppings),
    ).toThrow();
  });
  it("rejects an unknown product", () => {
    expect(() => priceWebItems([{ productId: "nope", quantity: 1 }], products, toppings)).toThrow();
  });
});

describe("store delivery date (server side)", () => {
  // 2026-12-10 23:30 in Bogotá (= 2026-12-11 04:30 UTC): "today" must be the 10th, not the 11th.
  const now = new Date("2026-12-11T04:30:00Z");
  const base = {
    name: "Ana",
    phone: "3001234567",
    address: "Calle 10 # 5-20",
    references: "Casa blanca",
    giftNote: "",
    title: "x",
    items: [{ productId: "caja", quantity: 1 }],
  };
  const check = (date: string) => createWebOrderSchema(now).safeParse({ ...base, date });

  it("rejects a past date", () => {
    expect(check("2026-12-04").success).toBe(false);
  });
  it("rejects today (Bogotá date)", () => {
    expect(check("2026-12-10").success).toBe(false);
  });
  it("accepts tomorrow (Bogotá date)", () => {
    expect(check("2026-12-11").success).toBe(true);
  });
  it("rejects a non-existent calendar date", () => {
    expect(check("2026-12-32").success).toBe(false);
    expect(check("2027-02-31").success).toBe(false);
  });
  it("uses the Bogotá day, so the rule moves at Colombian midnight", () => {
    expect(earliestWebDeliveryDate(new Date("2026-12-11T04:59:00Z"))).toBe("2026-12-11");
    expect(earliestWebDeliveryDate(new Date("2026-12-11T05:00:00Z"))).toBe("2026-12-12");
  });
  it("handles month and year boundaries", () => {
    expect(earliestWebDeliveryDate(new Date("2026-12-31T15:00:00Z"))).toBe("2027-01-01");
  });
});
