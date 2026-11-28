import { queryOptions, useQuery } from "@tanstack/react-query";

import { brand } from "@/data/brand";
import { supabase } from "@/integrations/supabase/client";

export type SiteSettings = {
  whatsapp_number: string;
  whatsapp_display: string;
  highlight_1: string;
  highlight_2: string;
  location: string;
  logo_url: string | null;
  slogan: string;
  hero_badge: string;
  hero_title: string;
};

export const defaultSettings: SiteSettings = {
  whatsapp_number: brand.whatsappNumber,
  whatsapp_display: brand.whatsappDisplay,
  highlight_1: "Frases personalizadas",
  highlight_2: "Chocolates rellenos",
  location: brand.location,
  logo_url: brand.logo,
  slogan: brand.tagline,
  hero_badge: "Detalles para toda ocasión",
  hero_title: "Detalles con sabor a chocolate para cualquier momento",
};

export const settingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: async (): Promise<SiteSettings> => {
    const { data, error } = await supabase
      .from("site_settings")
      .select("whatsapp_number, whatsapp_display, highlight_1, highlight_2, location, logo_url, slogan, hero_badge, hero_title")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw error;
    return data ?? defaultSettings;
  },
  staleTime: 60_000,
});

/** Settings edited in the admin panel; file defaults while loading. */
export function useSiteSettings(): SiteSettings {
  const { data } = useQuery(settingsQuery);
  return data ?? defaultSettings;
}
