import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

/** Public (non-privileged) client for auth calls made from the server. */
export function publicAuthClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/** Turns "usuario" or "correo" into the account email. Returns null when unknown. */
export async function resolveLoginEmail(login: string): Promise<string | null> {
  const value = login.trim().toLowerCase();
  if (value.includes("@")) return value;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profile } = await supabaseAdmin.from("profiles").select("id").eq("username", value).maybeSingle();
  if (!profile) return null;
  const { data } = await supabaseAdmin.auth.admin.getUserById(profile.id);
  return data.user?.email ?? null;
}
