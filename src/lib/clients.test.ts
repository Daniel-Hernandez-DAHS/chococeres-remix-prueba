import { describe, expect, it } from "vitest";

import { buildDrawPool, summarizeClients, type ClientOrder } from "./clients";

const now = new Date("2026-12-31T12:00:00.000Z");

function order(id: string, created_at: string, overrides: Partial<ClientOrder> = {}): ClientOrder {
  return { id, customer_name: "Ana", phone: "3001234567", status: "confirmed", total: 20000, created_at, ...overrides };
}

describe("clients", () => {
  it("includes the last 30 days and excludes older purchases", () => {
    const result = summarizeClients([
      order("inside", "2026-12-01T12:00:00.000Z"),
      order("outside", "2026-12-01T11:59:59.000Z", { customer_name: "Luis", phone: "3017654321" }),
    ], 30, now);
    expect(result.map((client) => client.name)).toEqual(["Ana"]);
  });

  it("groups all purchases from the same phone into one customer", () => {
    const result = summarizeClients([
      order("first", "2026-12-10T12:00:00.000Z", { total: 15000 }),
      order("latest", "2026-12-20T12:00:00.000Z", { customer_name: "Ana María", total: 25000 }),
    ], 30, now);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ name: "Ana María", purchases: 2, total: 40000, lastPurchase: "2026-12-20T12:00:00.000Z" });
  });

  it("uses the selected number of days for the draw", () => {
    const result = summarizeClients([
      order("recent", "2026-12-25T12:00:00.000Z"),
      order("old", "2026-12-20T12:00:00.000Z", { customer_name: "Luis", phone: "3017654321" }),
    ], 7, now);
    expect(result.map((client) => client.name)).toEqual(["Ana"]);
  });

  it("admits only the selected order statuses", () => {
    const result = summarizeClients([
      order("delivered", "2026-12-20T12:00:00.000Z", { status: "delivered" }),
      order("pending", "2026-12-21T12:00:00.000Z", { customer_name: "Luis", phone: "3017654321", status: "pending" }),
      order("confirmed", "2026-12-22T12:00:00.000Z", { customer_name: "Sara", phone: "3021112233", status: "confirmed" }),
    ], 30, now, ["delivered"]);
    expect(result.map((client) => client.name)).toEqual(["Ana"]);
  });

  it("gives each customer one draw opportunity per purchase", () => {
    const clients = summarizeClients([
      order("ana-1", "2026-12-10T12:00:00.000Z"),
      order("ana-2", "2026-12-11T12:00:00.000Z"),
      order("luis-1", "2026-12-12T12:00:00.000Z", { customer_name: "Luis", phone: "3017654321" }),
    ], 30, now);
    expect(buildDrawPool(clients).map((client) => client.name)).toEqual(["Ana", "Ana", "Luis"]);
  });
});
