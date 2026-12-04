import { ORDER_STATUSES, type OrderStatus } from "@/lib/orders";

export const CLIENT_MONTH_DAYS = 30;
export const MAX_DRAW_DAYS = 365;

export type ClientOrder = {
  id: string;
  customer_name: string;
  phone: string;
  status: OrderStatus;
  total: number;
  created_at: string;
};

export type ClientSummary = {
  key: string;
  name: string;
  phone: string;
  purchases: number;
  total: number;
  lastPurchase: string;
};

function isOrderStatus(status: string): status is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(status);
}

/** Groups matching orders by phone, so each customer appears only once. */
export function summarizeClients(
  orders: ClientOrder[],
  days: number,
  now: Date,
  statuses: readonly OrderStatus[] = ORDER_STATUSES,
): ClientSummary[] {
  const nowTime = now.getTime();
  const cutoff = nowTime - days * 24 * 60 * 60 * 1000;
  const allowed = new Set(statuses);
  const clients = new Map<string, ClientSummary>();

  for (const order of orders) {
    const createdTime = new Date(order.created_at).getTime();
    if (!Number.isFinite(createdTime) || createdTime < cutoff || createdTime > nowTime) continue;
    if (!isOrderStatus(order.status) || !allowed.has(order.status)) continue;

    const key = order.phone.replace(/\D/g, "") || order.id;
    const name = order.customer_name.trim() || "Sin nombre";
    const existing = clients.get(key);
    if (!existing) {
      clients.set(key, { key, name, phone: order.phone, purchases: 1, total: order.total, lastPurchase: order.created_at });
      continue;
    }

    existing.purchases += 1;
    existing.total += order.total;
    if (createdTime > new Date(existing.lastPurchase).getTime()) {
      existing.name = name;
      existing.phone = order.phone;
      existing.lastPurchase = order.created_at;
    }
  }

  return [...clients.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
}

/** Every purchase adds one draw ticket for its customer. */
export function buildDrawPool(clients: ClientSummary[]): ClientSummary[] {
  return clients.flatMap((client) => Array.from({ length: client.purchases }, () => client));
}
