import { queryOptions, useQuery } from "@tanstack/react-query";

import { type Catalog, catalogs as fileCatalogs } from "@/data/catalogs";
import { supabase } from "@/integrations/supabase/client";

export type DbCatalog = {
  slug: string;
  menu_label: string;
  badge: string;
  heading: string;
  section_title: string;
  order_title: string;
  active: boolean;
  sort_order: number;
};

export function catalogPath(slug: string) {
  return slug === "general" ? "/" : `/${slug}`;
}

export function toCatalog(c: DbCatalog): Catalog {
  const file = fileCatalogs.find((f) => f.slug === c.slug);
  return {
    slug: c.slug,
    menuLabel: c.menu_label,
    path: catalogPath(c.slug),
    badge: c.badge,
    heading: c.heading,
    sectionTitle: c.section_title,
    orderTitle: c.order_title,
    seoTitle: file?.seoTitle ?? `${c.menu_label} | Chococeres`,
    seoDescription: file?.seoDescription ?? `${c.heading}. Haz tu pedido por WhatsApp.`,
    productIds: file?.productIds ?? [],
  };
}

/** Active panels for the store (admins also see hidden ones, so filter). */
export const catalogsQuery = queryOptions({
  queryKey: ["catalogs"],
  queryFn: async (): Promise<DbCatalog[]> => {
    const { data, error } = await supabase.from("catalogs").select("*").order("sort_order").order("created_at");
    if (error) throw error;
    return data as DbCatalog[];
  },
  staleTime: 60_000,
});

export function useStoreCatalogs(): Catalog[] {
  const { data } = useQuery(catalogsQuery);
  return data ? data.filter((c) => c.active).map(toCatalog) : fileCatalogs;
}

/** Panel for a page; undefined once loaded when it does not exist or is hidden. */
export function useStoreCatalog(slug: string): { catalog: Catalog | undefined; loading: boolean } {
  const { data, isLoading } = useQuery(catalogsQuery);
  if (!data) return { catalog: fileCatalogs.find((c) => c.slug === slug), loading: isLoading };
  const row = data.find((c) => c.slug === slug && c.active);
  return { catalog: row ? toCatalog(row) : undefined, loading: false };
}
