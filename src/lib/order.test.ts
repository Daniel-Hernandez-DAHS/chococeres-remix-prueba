import { describe, expect, it } from "vitest";

import type { Product } from "@/data/products";
import {
  buildOrderMessage,
  buildWhatsAppUrl,
  cartLines,
  cartTotal,
  createOrderSchema,
  formatCOP,
  formatTime12,
} from "@/lib/order";

const catalog: Product[] = [
  { id: "bombones", name: "Caja de bombones", description: "", price: 30000, image: "" },
  { id: "ancheta", name: "Ancheta", description: "", price: 85000, image: "" },
];

const now = new Date(2026, 11, 20, 10, 0); // 20/12/2026

const validInput = {
  name: "Laura",
  phone: "300 123 4567",
  address: "Calle 10 # 5-20",
  references: "Casa blanca, portón café",
  date: new Date(2026, 11, 24),
  time: "15:00",
  filling: "",
  giftNote: "",
};

describe("pedido", () => {
  it("formatea pesos colombianos con punto de miles", () => {
    expect(formatCOP(145000)).toBe("$145.000");
  });

  it("calcula el total: 2 x 30.000 + 1 x 85.000 = 145.000", () => {
    const lines = cartLines({ bombones: 2, ancheta: 1 }, catalog);
    expect(cartTotal(lines)).toBe(145000);
  });

  it("muestra la hora en formato 3:00 p.m.", () => {
    expect(formatTime12("15:00")).toBe("3:00 p.m.");
  });

  it("arma el mensaje de WhatsApp con el formato pedido", () => {
    const details = createOrderSchema(now).parse(validInput);
    const lines = cartLines({ bombones: 2, ancheta: 1 }, catalog);
    expect(buildOrderMessage(details, lines)).toBe(
      [
        "Pedido Navideño Chococeres",
        "Nombre: Laura",
        "Teléfono: 3001234567",
        "Dirección: Calle 10 # 5-20",
        "Referencias: Casa blanca, portón café",
        "Entrega: 24/12/2026 3:00 p.m.",
        "Pedido:",
        "- 2 x Caja de bombones ($30.000)",
        "- 1 x Ancheta ($85.000)",
        "Total: $145.000",
      ].join("\n"),
    );
  });

  it("envía el pedido al WhatsApp +57 300 359 8288", () => {
    expect(buildWhatsAppUrl("hola")).toBe("https://wa.me/573003598288?text=hola");
  });

  it("exige al menos 1 día de anticipación", () => {
    const sameDay = createOrderSchema(now).safeParse({ ...validInput, date: new Date(2026, 11, 20) });
    const nextDay = createOrderSchema(now).safeParse({ ...validInput, date: new Date(2026, 11, 21) });
    expect(sameDay.success).toBe(false);
    expect(nextDay.success).toBe(true);
  });

  it("rechaza teléfonos que no tengan 10 dígitos", () => {
    const result = createOrderSchema(now).safeParse({ ...validInput, phone: "12345" });
    expect(result.success).toBe(false);
  });

  it("incluye el relleno o color elegido en el mensaje", () => {
    const details = createOrderSchema(now).parse({ ...validInput, filling: "Oreo" });
    const lines = cartLines({ bombones: 2, ancheta: 1 }, catalog);
    expect(buildOrderMessage(details, lines)).toContain("Relleno o color: Oreo");
  });

  it("el relleno es opcional", () => {
    const result = createOrderSchema(now).safeParse({ ...validInput, filling: "" });
    expect(result.success).toBe(true);
  });

  it("el nombre es opcional", () => {
    const result = createOrderSchema(now).safeParse({ ...validInput, name: "" });
    expect(result.success).toBe(true);
  });
});

describe("toppings", () => {
  it("unit price is product price plus the chosen topping", async () => {
    const { unitPrice } = await import("./order");
    const p = { id: "x", name: "Caja", description: "", price: 30000, image: null };
    expect(unitPrice(p, { id: "t", name: "Nutella", price: 2000 })).toBe(32000);
    expect(unitPrice(p)).toBe(30000);
  });
});
