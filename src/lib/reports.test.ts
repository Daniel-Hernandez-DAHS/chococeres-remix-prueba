import { describe, expect, it } from "vitest";

import { parseItemName, periodRange, shiftAnchor, summarizeReport, type ReportOrder } from "./reports";

function order(id: string, delivery_date: string, status: ReportOrder["status"], total: number, items: ReportOrder["items"] = []): ReportOrder {
  return { id, status, delivery_date, total, items, customer_name: "Ana", phone: "3001234567", address: "", references_note: "", gift_note: "", notes: "", source: "web", created_at: `${delivery_date}T12:00:00` };
}

describe("reports", () => {
  it("splits fortnights into 1–15 and 16–end of month", () => {
    expect(periodRange("fortnight", new Date(2026, 1, 10))).toEqual({ start: "2026-02-01", end: "2026-02-15" });
    expect(periodRange("fortnight", new Date(2026, 1, 20))).toEqual({ start: "2026-02-16", end: "2026-02-28" });
    expect(shiftAnchor("fortnight", new Date(2026, 0, 5), -1).getDate()).toBe(16);
  });

  it("weeks start on Monday", () => {
    expect(periodRange("week", new Date(2026, 11, 9))).toEqual({ start: "2026-12-07", end: "2026-12-13" });
  });

  it("sales total counts only confirmed and delivered orders; counts cover every status", () => {
    const r = summarizeReport([
      order("a", "2026-12-05", "pending", 10000),
      order("b", "2026-12-06", "confirmed", 20000),
      order("c", "2026-12-07", "delivered", 30000),
      order("d", "2026-11-30", "delivered", 99999),
    ], "month", periodRange("month", new Date(2026, 11, 1)));
    expect(r.sales).toBe(50000);
    expect(r.counts).toEqual({ pending: 1, confirmed: 1, delivered: 1 });
    expect(r.series.map((b) => b.label)).toEqual(["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5"]);
    expect(r.series[0]?.sales).toBe(50000);
  });

  it("includes pending orders in sales only when asked", () => {
    const r = summarizeReport([order("a", "2026-12-05", "pending", 10000)], "day", periodRange("day", new Date(2026, 11, 5)), true);
    expect(r.sales).toBe(10000);
  });

  it("ranks products and toppings from order lines", () => {
    expect(parseItemName('Caja + Oreo · Frase: "Te amo"')).toEqual({ product: "Caja", topping: "Oreo" });
    const r = summarizeReport([
      order("a", "2026-12-05", "confirmed", 0, [{ name: "Caja + Oreo", quantity: 2, price: 1000 }, { name: "Trufa", quantity: 5, price: 500 }]),
    ], "month", periodRange("month", new Date(2026, 11, 1)));
    expect(r.products[0]).toEqual({ name: "Trufa", units: 5, revenue: 2500 });
    expect(r.toppings).toEqual([{ name: "Oreo", units: 2 }]);
  });

  it("uses the order date, not the delivery date", () => {
    const o = { ...order("a", "2026-12-05", "confirmed", 10000), delivery_date: "2027-01-10" };
    expect(summarizeReport([o], "month", periodRange("month", new Date(2026, 11, 1))).sales).toBe(10000);
    expect(summarizeReport([o], "month", periodRange("month", new Date(2027, 0, 1))).sales).toBe(0);
  });
});
