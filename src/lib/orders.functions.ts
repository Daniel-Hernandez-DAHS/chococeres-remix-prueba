import { createServerFn } from "@tanstack/react-start";

import { createWebOrderSchema, itemsTotal, priceWebItems } from "@/lib/orders";

/** Public: stores a store order as "pending". Prices are recalculated here from the database. */
export const submitWebOrder = createServerFn({ method: "POST" })
  // Built per request so the earliest allowed delivery date is always today's.
  .inputValidator((input: unknown) => createWebOrderSchema().parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ids = [...new Set(data.items.map((i) => i.productId))];
    const [prod, top] = await Promise.all([
      supabaseAdmin
        .from("products")
        .select("id, name, price, active, topping_ids, phrase_enabled, phrase_max_length")
        .in("id", ids),
      supabaseAdmin.from("toppings").select("id, name, price, active"),
    ]);
    if (prod.error || top.error) {
      console.error("submitWebOrder lookup failed", prod.error?.message ?? top.error?.message);
      return { ok: false as const };
    }
    let items;
    try {
      items = priceWebItems(data.items, prod.data ?? [], top.data ?? []);
    } catch {
      return { ok: false as const };
    }
    const { error } = await supabaseAdmin.from("orders").insert({
      source: "web",
      status: "pending",
      customer_name: data.name,
      phone: data.phone,
      address: data.address,
      references_note: data.references,
      delivery_date: data.date,
      items,
      total: itemsTotal(items),
      gift_note: data.giftNote,
      title: data.title,
    });
    if (error) {
      console.error("submitWebOrder failed", error.message);
      return { ok: false as const };
    }
    return { ok: true as const };
  });
