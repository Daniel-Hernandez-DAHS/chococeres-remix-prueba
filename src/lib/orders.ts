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

/** What the store sends: ids only. The server looks up the real prices. */
export const webItemSchema = z.object({
  productId: z.string().min(1).max(120),
  toppingId: z.string().max(60).optional(),
  phrase: z.string().trim().max(30).optional(),
  quantity: z.number().int().min(1).max(50),
});
export type WebItem = z.infer<typeof webItemSchema>;

/** Order saved from the store when the customer sends it by WhatsApp. */
export const webOrderSchema = z.object({
  name: z.string().trim().min(2).max(60),
  phone: z.string().trim().regex(/^\d{10}$/),
  address: z.string().trim().min(5).max(150),
  references: z.string().trim().max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  giftNote: z.string().trim().max(200),
  title: z.string().trim().max(80),
  items: z.array(webItemSchema).min(1).max(60),
});
export type WebOrder = z.infer<typeof webOrderSchema>;

type PriceProduct = { id: string; name: string; price: number; active: boolean; topping_ids: string[]; phrase_enabled: boolean; phrase_max_length: number };
type PriceTopping = { id: string; name: string; price: number; active: boolean };

/** Prices each item from the official product and topping lists; unknown or disabled choices are rejected. */
export function priceWebItems(items: WebItem[], products: PriceProduct[], toppings: PriceTopping[]): OrderItem[] {
  return items.map((i) => {
    const p = products.find((x) => x.id === i.productId && x.active);
    if (!p) throw new Error("Producto no disponible");
    let name = p.name;
    let price = p.price;
    if (i.toppingId) {
      const t = toppings.find((x) => x.id === i.toppingId && x.active);
      if (!t || !p.topping_ids.includes(t.id)) throw new Error("Relleno no disponible");
      name += ` + ${t.name}`;
      price += t.price;
    }
    if (i.phrase) {
      if (!p.phrase_enabled) throw new Error("Frase no disponible");
      if (i.phrase.length > p.phrase_max_length) throw new Error("La frase supera el límite del producto");
      name += ` · Frase: "${i.phrase}"`;
    }
    return { name: name.slice(0, 120), quantity: i.quantity, price };
  });
}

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
