import { useQuery } from "@tanstack/react-query";
import { Instagram, MessageCircle, Monitor, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatCOP } from "@/lib/order";
import { STATUS_LABELS, type OrderStatus } from "@/lib/orders";
import { instagramUrl, useSiteSettings } from "@/lib/settings";

type Recent = { id: string; customer_name: string; phone: string; status: OrderStatus; total: number; delivery_date: string };

/** Shortcuts to the business WhatsApp and Instagram inboxes, plus recent customers to chat with. */
export function ChatsPanel() {
  const settings = useSiteSettings();
  const handle = settings.instagram_handle.replace(/^@/, "");
  const { data: recent = [] } = useQuery({
    queryKey: ["orders", "recent-chats"],
    queryFn: async (): Promise<Recent[]> => {
      const { data, error } = await supabase.from("orders").select("id, customer_name, phone, status, total, delivery_date").order("created_at", { ascending: false }).limit(40);
      if (error) throw error;
      const seen = new Set<string>();
      return (data as Recent[]).filter((o) => (seen.has(o.phone) ? false : (seen.add(o.phone), true))).slice(0, 15);
    },
  });

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className="space-y-3 rounded-3xl border bg-card p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-chocolate"><MessageCircle className="size-5 text-whatsapp" /> WhatsApp {settings.whatsapp_display}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button asChild className="bg-whatsapp text-white hover:bg-whatsapp/90">
            <a href="https://web.whatsapp.com/" target="_blank" rel="noopener noreferrer"><Monitor /> WhatsApp Web</a>
          </Button>
          <Button asChild variant="outline">
            <a href="whatsapp://"><Smartphone /> Abrir la app</a>
          </Button>
        </div>
        <details className="rounded-2xl bg-secondary px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold text-chocolate">¿Cómo leen los mensajes las dos personas?</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>En el celular principal: WhatsApp Business › Ajustes › Dispositivos vinculados › Vincular un dispositivo.</li>
            <li>En el segundo celular: instala WhatsApp Business, toca ⋮ en la primera pantalla y elige «Vincular como dispositivo complementario». Escanea el código.</li>
            <li>En computador: abre WhatsApp Web y escanea el código.</li>
          </ol>
          <p className="mt-2 text-muted-foreground">Así ambas personas reciben y responden los mismos chats al tiempo (hasta 4 dispositivos).</p>
        </details>
      </section>

      <section className="space-y-3 rounded-3xl border bg-card p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-chocolate"><Instagram className="size-5 text-primary" /> Instagram @{handle}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button asChild>
            <a href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener noreferrer"><MessageCircle /> Mensajes directos</a>
          </Button>
          <Button asChild variant="outline">
            <a href={instagramUrl(handle)} target="_blank" rel="noopener noreferrer"><Instagram /> Ver perfil</a>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">El número y el usuario se cambian en Configuración.</p>
      </section>

      <section className="space-y-3 rounded-3xl border bg-card p-5 shadow-card md:col-span-2">
        <h2 className="font-display text-lg font-semibold text-chocolate">Clientes recientes</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aún no hay pedidos.</p>
        ) : (
          <ul className="divide-y">
            {recent.map((o) => (
              <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-chocolate">{o.customer_name || "Sin nombre"}</p>
                  <p className="truncate text-xs text-muted-foreground">{o.phone} · {STATUS_LABELS[o.status]} · {formatCOP(o.total)}</p>
                </div>
                <Button asChild size="sm" className="bg-whatsapp text-white hover:bg-whatsapp/90">
                  <a href={`https://wa.me/57${o.phone}`} target="_blank" rel="noopener noreferrer"><MessageCircle /> Chatear</a>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
