import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { CatalogSlug } from "@/data/catalogs";
import { type Product, products as fallbackProducts } from "@/data/products";
import { catalogs } from "@/data/catalogs";

export type DbProduct = {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  tag: string | null;
  catalogs: string[];
  active: boolean;
  sort_order: number;
};

export function toProduct(p: DbProduct): Product {
  const product: Product = { id: p.id, name: p.name, description: p.description, price: p.price, image: p.image_url };
  if (p.tag) product.tag = p.tag;
  return product;
}

/** Products from the file, used while the store's products load. */
export function fallbackFor(slug: CatalogSlug): Product[] {
  const ids = catalogs.find((c) => c.slug === slug)?.productIds ?? [];
  return ids.map((id) => fallbackProducts.find((p) => p.id === id)).filter((p): p is Product => !!p);
}

export const catalogProductsQuery = (slug: CatalogSlug) =>
  queryOptions({
    queryKey: ["products", "catalog", slug],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .contains("catalogs", [slug])
        .order("sort_order")
        .order("created_at");
      if (error) throw error;
      return (data as DbProduct[]).map(toProduct);
    },
  });

export const adminProductsQuery = queryOptions({
  queryKey: ["products", "admin"],
  queryFn: async (): Promise<DbProduct[]> => {
    const { data, error } = await supabase.from("products").select("*").order("sort_order").order("created_at");
    if (error) throw error;
    return data as DbProduct[];
  },
});

export function slugify(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "producto"
  );
}
