import { z } from "zod";

export const ORDER_STATUSES = ["pending", "confirmed", "delivered"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente de confirmar",
  confirmed: "Confirmado",
  delivered: "Entregado",
};

export const orderItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.number().int().min(1).max(50),
  price: z.number().int().min(0).max(10_000_000),
});
export type OrderItem = z.infer<typeof orderItemSchema>;

export function itemsTotal(items: OrderItem[]): number {
  return items.reduce((s, i) => s + i.quantity * i.price, 0);
}

/** Order saved from the store when the customer sends it by WhatsApp. */
export const webOrderSchema = z.object({
  name: z.string().trim().max(60),
  phone: z.string().trim().regex(/^\d{10}$/),
  address: z.string().trim().min(5).max(150),
  references: z.string().trim().max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().max(10),
  filling: z.string().trim().max(60),
  giftNote: z.string().trim().max(200),
  title: z.string().trim().max(80),
  items: z.array(orderItemSchema).min(1).max(60),
});
export type WebOrder = z.infer<typeof webOrderSchema>;

export type DbOrder = {
  id: string;
  source: string;
  status: OrderStatus;
  customer_name: string;
  phone: string;
  address: string;
  references_note: string;
  delivery_date: string;
  delivery_time: string;
  items: OrderItem[];
  total: number;
  filling: string;
  gift_note: string;
  notes: string;
  title: string;
  created_at: string;
};
