import { addDays, format, startOfDay } from "date-fns";
import { z } from "zod";

import { brand } from "@/data/brand";
import type { Product } from "@/data/products";

export type Cart = Record<string, number>;

export type Topping = { id: string; name: string; price: number };

export type CartLine = { key: string; product: Product; topping?: Topping; quantity: number; subtotal: number };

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

/** Rellenos disponibles para los chocolates */
export const FILLINGS = ["Maní", "Oreo", "Quipitos", "Caramelo salado"] as const;

/** Horarios de entrega disponibles, cada 30 minutos de 8:00 a.m. a 6:00 p.m. */
export const TIME_SLOTS: string[] = Array.from({ length: 21 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

/** "15:00" -> "3:00 p.m." */
export function formatTime12(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  const suffix = h >= 12 ? "p.m." : "a.m.";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("57")) digits = digits.slice(2);
  return digits;
}

export function createOrderSchema(now: Date = new Date()) {
  const minDate = minDeliveryDate(now);
  return z.object({
    name: z.string().trim().max(60, "Máximo 60 caracteres"),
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
    time: z
      .string()
      .min(1, "Elige la hora aproximada")
      .refine((t) => TIME_SLOTS.includes(t), "Elige una hora de la lista"),
    filling: z.string().trim().max(60, "Máximo 60 caracteres"),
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
    details.name ? `Nombre: ${details.name}` : null,
    `Teléfono: ${details.phone}`,
    `Dirección: ${details.address}`,
    `Referencias: ${details.references}`,
    `Entrega: ${format(details.date, "dd/MM/yyyy")} ${formatTime12(details.time)}`,
    details.filling ? `Relleno o color: ${details.filling}` : null,
    details.giftNote ? `Nota para la tarjeta: ${details.giftNote}` : null,
    "Pedido:",
    ...lines.map((l) =>
      l.topping
        ? `- ${l.quantity} x ${l.product.name} + ${l.topping.name} (${formatCOP(unitPrice(l.product, l.topping))})`
        : `- ${l.quantity} x ${l.product.name} (${formatCOP(l.product.price)})`,
    ),
    `Total: ${formatCOP(cartTotal(lines))}`,
  ];
  return rows.filter((r): r is string => r !== null).join("\n");
}

export function buildWhatsAppUrl(message: string, number: string = brand.whatsappNumber): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
