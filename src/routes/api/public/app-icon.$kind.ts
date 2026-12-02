import { createFileRoute } from "@tanstack/react-router";

import { adminIconPath, logoPathFromUrl } from "@/lib/logo-paths";

// Public: serves only the brand logo (already shown on the public site) as an app icon.
export const Route = createFileRoute("/api/public/app-icon/$kind")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const admin = params.kind === "admin";
        const fallback = new URL(admin ? "/admin-icon-512.png" : "/icon-512.png", request.url);
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data } = await supabaseAdmin.from("site_settings").select("logo_url").eq("id", 1).maybeSingle();
          const path = logoPathFromUrl(data?.logo_url ?? null);
          if (!path) return Response.redirect(fallback, 302);
          const file = await supabaseAdmin.storage.from("product-images").download(admin ? adminIconPath(path) : path);
          if (file.error || !file.data) return Response.redirect(fallback, 302);
          return new Response(file.data, {
            headers: { "Content-Type": file.data.type || "image/png", "Cache-Control": "public, max-age=300" },
          });
        } catch {
          return Response.redirect(fallback, 302);
        }
      },
    },
  },
});
