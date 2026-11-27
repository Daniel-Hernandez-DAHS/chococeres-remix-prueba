import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { defaultSettings, settingsQuery, type SiteSettings } from "@/lib/settings";

function formatDisplay(digits: string) {
  const d = digits.startsWith("57") ? digits.slice(2) : digits;
  return `+57 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`.trim();
}

export function SettingsPanel() {
  const qc = useQueryClient();
  const { data } = useQuery(settingsQuery);
  const [form, setForm] = useState<SiteSettings>(defaultSettings);
  useEffect(() => { if (data) setForm(data); }, [data]);

  const save = useMutation({
    mutationFn: async (f: SiteSettings) => {
      let digits = f.whatsapp_number.replace(/\D/g, "");
      if (digits.length === 10) digits = `57${digits}`;
      if (!/^57\d{10}$/.test(digits)) throw new Error("Escribe un celular de 10 dígitos");
      if (!f.highlight_1.trim() || !f.highlight_2.trim() || !f.location.trim()) throw new Error("Completa los tres mensajes");
      const row = {
        whatsapp_number: digits,
        whatsapp_display: formatDisplay(digits),
        highlight_1: f.highlight_1.trim().slice(0, 40),
        highlight_2: f.highlight_2.trim().slice(0, 40),
        location: f.location.trim().slice(0, 60),
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from("site_settings").update(row).eq("id", 1);
      if (error) throw new Error("No se pudo guardar");
    },
    onSuccess: () => { toast.success("Configuración guardada"); qc.invalidateQueries({ queryKey: ["site-settings"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const field = (key: keyof SiteSettings, label: string, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`set-${key}`}>{label}</Label>
      <Input id={`set-${key}`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <form
      onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(form); }}
      className="max-w-xl space-y-6 rounded-3xl border bg-card p-5 shadow-card"
    >
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-chocolate">WhatsApp</h2>
        {field("whatsapp_number", "Número de WhatsApp", "Recibe los pedidos y es el botón de contacto del pie de página. Ej. 300 359 8288")}
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-chocolate">Mensajes destacados de la portada</h2>
        {field("highlight_1", "Mensaje 1")}
        {field("highlight_2", "Mensaje 2")}
        {field("location", "Ubicación")}
      </section>
      <Button type="submit" disabled={save.isPending}>{save.isPending ? "Guardando..." : "Guardar cambios"}</Button>
    </form>
  );
}
