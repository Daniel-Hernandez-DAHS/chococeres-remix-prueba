import { queryOptions, useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Topping } from "@/lib/order";

export type DbTopping = Topping & { active: boolean; sort_order: number };

export const toppingsQuery = queryOptions({
  queryKey: ["toppings"],
  queryFn: async (): Promise<DbTopping[]> => {
    const { data, error } = await supabase.from("toppings").select("id, name, price, active, sort_order").order("sort_order").order("created_at");
    if (error) throw error;
    return data as DbTopping[];
  },
  staleTime: 60_000,
});

/** Active toppings enabled for a product. */
export function toppingsFor(all: DbTopping[] | undefined, ids: string[] | undefined): Topping[] {
  if (!all || !ids?.length) return [];
  return all.filter((t) => t.active && ids.includes(t.id)).map(({ id, name, price }) => ({ id, name, price }));
}

export function useToppings() {
  return useQuery(toppingsQuery).data;
}
