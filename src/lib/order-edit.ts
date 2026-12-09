import { z } from "zod";

import { normalizePhone } from "./order";
import { itemsTotal, ORDER_STATUSES, orderItemSchema, type OrderItem } from "./orders";

export const orderEditSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del cliente").max(60),
  phone: z.string().transform(normalizePhone).pipe(z.string().regex(/^\d{10}$/, "Escribe un teléfono de 10 dígitos")),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige la fecha de entrega").refine((date) => {
    const parsed = new Date(`${date}T12:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
  }, "Elige una fecha válida"),
  address: z.string().trim().max(150),
  references: z.string().trim().max(200),
  giftNote: z.string().trim().max(200),
  notes: z.string().trim().max(300),
  title: z.string().trim().max(80),
  filling: z.string().trim().max(200),
  status: z.enum(ORDER_STATUSES),
  items: z.array(orderItemSchema).min(1, "Agrega al menos un producto").max(60),
});

export function buildOrderUpdate(draft: z.input<typeof orderEditSchema>) {
  const f = orderEditSchema.parse(draft);
  return {
    customer_name: f.name, phone: f.phone, delivery_date: f.date,
    address: f.address, references_note: f.references, gift_note: f.giftNote,
    notes: f.notes, title: f.title, filling: f.filling, status: f.status,
    items: f.items, total: itemsTotal(f.items),
  };
}

export function orderWhatsAppUrl(phone: string): string {
  return `https://wa.me/57${normalizePhone(phone)}`;
}

export function copyOrderItems(items: OrderItem[]): OrderItem[] {
  return items.map((item) => ({ ...item }));
}