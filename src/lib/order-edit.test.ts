import { describe, expect, it } from "vitest";
import { buildOrderUpdate, copyOrderItems, orderWhatsAppUrl } from "./order-edit";

const draft = {
  name: "Ana", phone: "3001234567", date: "2026-12-12", address: "Calle 10",
  references: "Portón verde", giftNote: "Feliz día", notes: "Pendiente de pago",
  title: "Pedido Navidad", filling: "", status: "confirmed" as const,
  items: [{ name: 'Caja + Oreo · Frase: "Te amo"', quantity: 2, price: 32000 }],
};

describe("admin order editing", () => {
  it("updates payment notes without resetting a confirmed order", () => {
    const update = buildOrderUpdate({ ...draft, notes: "Anticipo pagado, comprobante recibido" });
    expect(update.notes).toBe("Anticipo pagado, comprobante recibido");
    expect(update.status).toBe("confirmed");
  });
  it("uses the changed phone in both the saved order and WhatsApp link", () => {
    const update = buildOrderUpdate({ ...draft, phone: "+57 301 987 6543" });
    expect(update.phone).toBe("3019876543");
    expect(orderWhatsAppUrl(update.phone)).toBe("https://wa.me/573019876543");
  });
  it("updates customer, delivery, references and dedication", () => {
    expect(buildOrderUpdate({ ...draft, name: "María", date: "2026-12-15", address: "Carrera 8",
      references: "Casa azul", giftNote: "Para ti", title: "Cumpleaños" })).toMatchObject({
      customer_name: "María", delivery_date: "2026-12-15", address: "Carrera 8",
      references_note: "Casa azul", gift_note: "Para ti", title: "Cumpleaños",
    });
  });
  it("recalculates total after editing products, quantities and prices", () => {
    const update = buildOrderUpdate({ ...draft, items: [
      { name: 'Caja + Maní · Frase: "Gracias"', quantity: 3, price: 31000 },
      { name: "Detalle", quantity: 1, price: 12000 },
    ] });
    expect(update.total).toBe(105000);
    expect(update.items[0]?.name).toBe('Caja + Maní · Frase: "Gracias"');
  });
  it("does not overwrite source, creation date or id", () => {
    const update = buildOrderUpdate(draft);
    expect(update).not.toHaveProperty("source");
    expect(update).not.toHaveProperty("created_at");
    expect(update).not.toHaveProperty("id");
  });
  it("keeps draft edits separate from the original items", () => {
    const items = copyOrderItems(draft.items);
    const first = items[0];
    if (!first) throw new Error("Missing fixture");
    first.name = "Otro producto";
    expect(draft.items[0]?.name).toBe('Caja + Oreo · Frase: "Te amo"');
  });
  it("rejects invalid phones, impossible dates and empty orders", () => {
    expect(() => buildOrderUpdate({ ...draft, phone: "123" })).toThrow();
    expect(() => buildOrderUpdate({ ...draft, date: "2026-02-31" })).toThrow();
    expect(() => buildOrderUpdate({ ...draft, items: [] })).toThrow();
  });
});