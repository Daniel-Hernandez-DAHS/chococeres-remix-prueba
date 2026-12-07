import { queryOptions, useQuery } from "@tanstack/react-query";

import { brand } from "@/data/brand";
import { supabase } from "@/integrations/supabase/client";
import { normalizeDripStyle, type DripStyle } from "@/lib/drip";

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
  instagram_handle: string;
  payment_message: string;
  bank_accounts: string;
  background_url: string | null;
  drip_enabled: boolean;
  drip_style: DripStyle;
  drip_custom_url: string | null;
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
  instagram_handle: "chococeres",
  payment_message: "Para hacer la reserva de tu pedido debes pagar el 50% del total y enviarnos el comprobante por WhatsApp.",
  bank_accounts: "",
  background_url: null,
  drip_enabled: true,
  drip_style: "organico",
  drip_custom_url: null,
};

export const instagramUrl = (handle: string) => `https://www.instagram.com/${handle.replace(/^@/, "")}/`;

export const settingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: async (): Promise<SiteSettings> => {
    const { data, error } = await supabase
      .from("site_settings")
      .select("whatsapp_number, whatsapp_display, highlight_1, highlight_2, location, logo_url, slogan, hero_badge, hero_title, instagram_handle, payment_message, bank_accounts, background_url, drip_enabled, drip_style, drip_custom_url")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw error;
    return data ? { ...data, drip_style: normalizeDripStyle(data.drip_style) } : defaultSettings;
  },
  staleTime: 60_000,
});

/** Settings edited in the admin panel; file defaults while loading. */
export function useSiteSettings(): SiteSettings {
  const { data } = useQuery(settingsQuery);
  return data ?? defaultSettings;
}
