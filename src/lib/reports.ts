import type { OrderItem, OrderStatus } from "@/lib/orders";

export const REPORT_PERIODS = ["day", "week", "fortnight", "month", "year"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];
export const PERIOD_LABELS: Record<ReportPeriod, string> = {
  day: "Día", week: "Semana", fortnight: "Quincena", month: "Mes", year: "Año",
};

/** Statuses that count as real sales (pending orders are not money yet). */
export const SALE_STATUSES: OrderStatus[] = ["confirmed", "delivered"];

export type ReportOrder = {
  id: string; status: OrderStatus; delivery_date: string; total: number; items: OrderItem[];
  customer_name: string; phone: string; address: string; references_note: string;
  gift_note: string; notes: string; source: string; created_at: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Inclusive [start, end] range (YYYY-MM-DD) of the period containing `anchor`. Weeks start Monday; fortnights are 1–15 and 16–end. */
export function periodRange(period: ReportPeriod, anchor: Date): { start: string; end: string } {
  const y = anchor.getFullYear(), m = anchor.getMonth(), d = anchor.getDate();
  switch (period) {
    case "day": return { start: ymd(anchor), end: ymd(anchor) };
    case "week": {
      const offset = (anchor.getDay() + 6) % 7;
      return { start: ymd(new Date(y, m, d - offset)), end: ymd(new Date(y, m, d - offset + 6)) };
    }
    case "fortnight":
      return d <= 15 ? { start: ymd(new Date(y, m, 1)), end: ymd(new Date(y, m, 15)) }
        : { start: ymd(new Date(y, m, 16)), end: ymd(new Date(y, m + 1, 0)) };
    case "month": return { start: ymd(new Date(y, m, 1)), end: ymd(new Date(y, m + 1, 0)) };
    case "year": return { start: `${y}-01-01`, end: `${y}-12-31` };
  }
}

/** Moves the anchor one period forward (+1) or back (-1). */
export function shiftAnchor(period: ReportPeriod, anchor: Date, step: 1 | -1): Date {
  const y = anchor.getFullYear(), m = anchor.getMonth(), d = anchor.getDate();
  switch (period) {
    case "day": return new Date(y, m, d + step);
    case "week": return new Date(y, m, d + 7 * step);
    case "fortnight": {
      if (step === 1) return d <= 15 ? new Date(y, m, 16) : new Date(y, m + 1, 1);
      return d <= 15 ? new Date(y, m - 1, 16) : new Date(y, m, 1);
    }
    case "month": return new Date(y, m + step, 1);
    case "year": return new Date(y + step, 0, 1);
  }
}

/** Date the order was placed (local day of created_at), the reference date for reports. */
export function orderDate(o: { created_at: string }): string {
  return ymd(new Date(o.created_at));
}

/** Splits an order line name like `Caja + Oreo · Frase: "x"` into product and topping. */
export function parseItemName(name: string): { product: string; topping: string | null } {
  const base = name.split(" · ")[0] ?? name;
  const idx = base.indexOf(" + ");
  if (idx === -1) return { product: base.trim(), topping: null };
  return { product: base.slice(0, idx).trim(), topping: base.slice(idx + 3).trim() || null };
}

export type ReportSummary = {
  sales: number;
  counts: Record<OrderStatus, number>;
  totalOrders: number;
  products: { name: string; units: number; revenue: number }[];
  toppings: { name: string; units: number }[];
  series: { label: string; key: string; sales: number; orders: number }[];
};

/** Aggregates orders whose order (creation) date falls within the range. Sales, ranking and chart use confirmed + delivered orders, plus pending when includePending. Months chart by weeks (days 1–7, 8–14…). */
export function summarizeReport(orders: ReportOrder[], period: ReportPeriod, range: { start: string; end: string }, includePending = false): ReportSummary {
  const counted: OrderStatus[] = includePending ? [...SALE_STATUSES, "pending"] : SALE_STATUSES;
  const inRange = orders.filter((o) => orderDate(o) >= range.start && orderDate(o) <= range.end);
  const counts: Record<OrderStatus, number> = { pending: 0, confirmed: 0, delivered: 0 };
  const products = new Map<string, { units: number; revenue: number }>();
  const toppings = new Map<string, number>();
  const series = new Map<string, { label: string; sales: number; orders: number }>();

  // Buckets: hours not stored, so a day shows one bar; year → months; others → days.
  if (period === "year") {
    const y = range.start.slice(0, 4);
    for (let i = 1; i <= 12; i++) series.set(`${y}-${pad(i)}`, { label: MONTHS[i - 1] ?? "", sales: 0, orders: 0 });
  } else if (period === "month") {
    const last = Number(range.end.slice(8, 10));
    for (let w = 0; w * 7 < last; w++) series.set(`w${w}`, { label: `Sem ${w + 1}`, sales: 0, orders: 0 });
  } else {
    const [sy, sm, sd] = range.start.split("-").map(Number);
    for (let dt = new Date(sy ?? 0, (sm ?? 1) - 1, sd ?? 1); ymd(dt) <= range.end; dt.setDate(dt.getDate() + 1)) {
      series.set(ymd(dt), { label: `${dt.getDate()}/${dt.getMonth() + 1}`, sales: 0, orders: 0 });
    }
  }

  let sales = 0;
  for (const o of inRange) {
    const day = orderDate(o);
    counts[o.status] = (counts[o.status] ?? 0) + 1;
    if (!counted.includes(o.status)) continue;
    sales += o.total;
    const bucket = series.get(period === "year" ? day.slice(0, 7) : period === "month" ? `w${Math.floor((Number(day.slice(8, 10)) - 1) / 7)}` : day);
    if (bucket) { bucket.sales += o.total; bucket.orders += 1; }
    for (const it of o.items ?? []) {
      const { product, topping } = parseItemName(it.name);
      const p = products.get(product) ?? { units: 0, revenue: 0 };
      p.units += it.quantity; p.revenue += it.quantity * it.price;
      products.set(product, p);
      if (topping) toppings.set(topping, (toppings.get(topping) ?? 0) + it.quantity);
    }
  }

  return {
    sales, counts, totalOrders: inRange.length,
    products: [...products].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.units - a.units || b.revenue - a.revenue),
    toppings: [...toppings].map(([name, units]) => ({ name, units })).sort((a, b) => b.units - a.units),
    series: [...series].map(([key, v]) => ({ key, ...v })),
  };
}

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
