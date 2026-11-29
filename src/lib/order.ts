import { addDays, format, startOfDay } from "date-fns";
import { z } from "zod";

import { brand } from "@/data/brand";
import type { Product } from "@/data/products";

export type Cart = Record<string, number>;

export type Topping = { id: string; name: string; price: number };

export type CartLine = { key: string; product: Product; topping?: Topping; phrase?: string; quantity: number; subtotal: number };

/** Máximo de letras para la frase en chocolate. */
export const MAX_PHRASE = 30;

/** Precio de una unidad: producto + relleno elegido. */
export function unitPrice(product: Product, topping?: Topping): number {
  return product.price + (topping?.price ?? 0);
}

export const MAX_QTY_PER_PRODUCT = 50;
/** Días de anticipación mínimos para la entrega */
export const MIN_DAYS_AHEAD = 1;

export function formatCOP(value: number): string {
  const rounded = Math.round(value);
  return "$" + String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function cartLines(cart: Cart, catalog: Product[]): CartLine[] {
  return catalog.flatMap((p) => {
    const quantity = cart[p.id] ?? 0;
    return quantity > 0 ? [{ key: p.id, product: p, quantity, subtotal: quantity * p.price }] : [];
  });
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.subtotal, 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function minDeliveryDate(now: Date = new Date()): Date {
  return startOfDay(addDays(now, MIN_DAYS_AHEAD));
}

export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("57")) digits = digits.slice(2);
  return digits;
}

export function createOrderSchema(now: Date = new Date()) {
  const minDate = minDeliveryDate(now);
  return z.object({
    name: z.string().trim().min(2, "Escribe tu nombre").max(60, "Máximo 60 caracteres"),
    phone: z
      .string()
      .trim()
      .min(1, "Escribe tu teléfono")
      .transform(normalizePhone)
      .refine((v) => /^\d{10}$/.test(v), "Escribe un teléfono de 10 dígitos"),
    address: z
      .string()
      .trim()
      .min(5, "Escribe la dirección de entrega")
      .max(150, "Máximo 150 caracteres"),
    references: z
      .string()
      .trim()
      .min(3, "Cuéntanos cómo llegar (ej. casa blanca, portón café)")
      .max(200, "Máximo 200 caracteres"),
    date: z
      .date({ required_error: "Elige la fecha de entrega", invalid_type_error: "Elige la fecha de entrega" })
      .refine((d) => startOfDay(d) >= minDate, `Pide con al menos ${MIN_DAYS_AHEAD} día de anticipación`),
    giftNote: z.string().trim().max(200, "Máximo 200 caracteres"),
  });
}

export type OrderDetails = z.output<ReturnType<typeof createOrderSchema>>;

export function buildOrderMessage(
  details: OrderDetails,
  lines: CartLine[],
  title = "Pedido Navideño Chococeres",
): string {
  const rows = [
    title,
    `Nombre: ${details.name}`,
    `Teléfono: ${details.phone}`,
    `Dirección: ${details.address}`,
    `Referencias: ${details.references}`,
    `Entrega: ${format(details.date, "dd/MM/yyyy")}`,
    details.giftNote ? `Nota para la tarjeta: ${details.giftNote}` : null,
    "Pedido:",
    ...lines.map((l) => {
      const name = l.topping ? `${l.product.name} + ${l.topping.name}` : l.product.name;
      const phrase = l.phrase ? ` · Frase: "${l.phrase}"` : "";
      return `- ${l.quantity} x ${name} (${formatCOP(unitPrice(l.product, l.topping))})${phrase}`;
    }),
    `Total: ${formatCOP(cartTotal(lines))}`,
  ];
  return rows.filter((r): r is string => r !== null).join("\n");
}

export function buildWhatsAppUrl(message: string, number: string = brand.whatsappNumber): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
