import { createServerFn } from "@tanstack/react-start";

import { itemsTotal, webOrderSchema } from "@/lib/orders";

/** Public: stores a store order as "pending" so it shows up in the admin calendar. */
export const submitWebOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => webOrderSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("orders").insert({
      source: "web",
      status: "pending",
      customer_name: data.name,
      phone: data.phone,
      address: data.address,
      references_note: data.references,
      delivery_date: data.date,
      delivery_time: data.time,
      items: data.items,
      total: itemsTotal(data.items),
      filling: data.filling,
      gift_note: data.giftNote,
      title: data.title,
    });
    if (error) {
      console.error("submitWebOrder failed", error.message);
      return { ok: false as const };
    }
    return { ok: true as const };
  });
