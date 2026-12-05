import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { defaultSettings, settingsQuery, type SiteSettings } from "@/lib/settings";

import { adminIconPath, logoPathFromUrl } from "@/lib/logo-paths";

import { LogoCropDialog } from "./LogoCropDialog";
import { ToppingsManager } from "./ToppingsManager";
import { ChocolateDrip } from "@/components/catalog/ChocolateDrip";

export const MAX_SLOGAN = 250;

function formatDisplay(digits: string) {
  const d = digits.startsWith("57") ? digits.slice(2) : digits;
  return `+57 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`.trim();
}

const MAX_BG_BYTES = 800 * 1024;

export function SettingsPanel() {
  const qc = useQueryClient();
  const { data } = useQuery(settingsQuery);
  const [form, setForm] = useState<SiteSettings>(defaultSettings);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [adminIcon, setAdminIcon] = useState<File | null>(null);
  const [rawLogo, setRawLogo] = useState<File | null>(null);
  const [bgFile, setBgFile] = useState<File | null>(null);
  const [bgPreview, setBgPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!bgFile) { setBgPreview(null); return; }
    const url = URL.createObjectURL(bgFile);
    setBgPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [bgFile]);
  const pickBackground = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast.error("Usa una imagen JPG, PNG o WEBP"); return; }
    if (file.size > MAX_BG_BYTES) { toast.error("La imagen pesa más de 800 KB. Comprímela e inténtalo de nuevo"); return; }
    setBgFile(file);
  };
  useEffect(() => { if (data) setForm(data); }, [data]);
  useEffect(() => {
    if (!logoFile) { setLogoPreview(null); return; }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  const save = useMutation({
    mutationFn: async (f: SiteSettings) => {
      let digits = f.whatsapp_number.replace(/\D/g, "");
      if (digits.length === 10) digits = `57${digits}`;
      if (!/^57\d{10}$/.test(digits)) throw new Error("Escribe un celular de 10 dígitos");
      if (!f.highlight_1.trim() || !f.highlight_2.trim() || !f.location.trim()) throw new Error("Completa los tres mensajes");
      if (!f.payment_message.trim()) throw new Error("Escribe el mensaje del anticipo");
      if (!f.hero_badge.trim() || !f.hero_title.trim()) throw new Error("Completa la insignia y el título de la portada");
      if (f.slogan.trim().length > MAX_SLOGAN) throw new Error(`El slogan admite máximo ${MAX_SLOGAN} caracteres`);
      let logo_url = f.logo_url;
      if (logoFile) {
        const path = `branding/logo-${Date.now()}.png`;
        const up = await supabase.storage.from("product-images").upload(path, logoFile, { contentType: "image/png" });
        if (up.error) throw new Error("No se pudo subir el logo");
        if (adminIcon) await supabase.storage.from("product-images").upload(adminIconPath(path), adminIcon, { contentType: "image/png" });
        const signed = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
        if (signed.error) throw new Error("No se pudo guardar el logo");
        logo_url = signed.data.signedUrl;
      }
      let background_url = f.background_url;
      if (bgFile) {
        const ext = bgFile.type.split("/")[1] ?? "jpg";
        const path = `branding/background-${Date.now()}.${ext}`;
        const up = await supabase.storage.from("product-images").upload(path, bgFile, { contentType: bgFile.type });
        if (up.error) throw new Error("No se pudo subir el fondo");
        const signed = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
        if (signed.error) throw new Error("No se pudo guardar el fondo");
        background_url = signed.data.signedUrl;
      }
      const row = {
        background_url,
        drip_enabled: f.drip_enabled,
        drip_style: f.drip_style === "ondas" ? "ondas" : "organico",
        whatsapp_number: digits,
        whatsapp_display: formatDisplay(digits),
        highlight_1: f.highlight_1.trim().slice(0, 40),
        highlight_2: f.highlight_2.trim().slice(0, 40),
        location: f.location.trim().slice(0, 60),
        logo_url,
        slogan: f.slogan.trim(),
        hero_badge: f.hero_badge.trim().slice(0, 60),
        hero_title: f.hero_title.trim().slice(0, 120),
        instagram_handle: f.instagram_handle.trim().replace(/^@/, "").replace(/[^A-Za-z0-9._]/g, "").slice(0, 30) || "chococeres",
        payment_message: f.payment_message.trim().slice(0, 400),
        bank_accounts: f.bank_accounts.trim().slice(0, 600),
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from("site_settings").update(row).eq("id", 1);
      if (error) throw new Error("No se pudo guardar");
      const old = logoPathFromUrl(data?.logo_url ?? null);
      const oldBg = logoPathFromUrl(data?.background_url ?? null);
      if (oldBg && data?.background_url !== background_url) await supabase.storage.from("product-images").remove([oldBg]).catch(() => undefined);
      if (old && data?.logo_url !== logo_url) await supabase.storage.from("product-images").remove([old, adminIconPath(old)]).catch(() => undefined);
    },
    onSuccess: () => { toast.success("Configuración guardada"); setLogoFile(null); setAdminIcon(null); setBgFile(null); qc.invalidateQueries({ queryKey: ["site-settings"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const field = (key: "whatsapp_number" | "instagram_handle" | "highlight_1" | "highlight_2" | "location" | "hero_badge" | "hero_title", label: string, hint?: string, max?: number) => (
    <div className="space-y-1.5">
      <Label htmlFor={`set-${key}`}>{label}</Label>
      <Input id={`set-${key}`} value={form[key]} maxLength={max} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  const shownLogo = logoPreview ?? form.logo_url;
  const shownBg = bgPreview ?? form.background_url;

  return (
    <div className="grid max-w-xl gap-6">
      <form
        onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(form); }}
        className="space-y-6 rounded-3xl border bg-card p-5 shadow-card"
      >
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-chocolate">Logo</h2>
          <div className="flex items-center gap-4">
            <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border bg-muted">
              {shownLogo ? <img src={shownLogo} alt="Logo" className="size-full object-contain" /> : <span className="text-xs text-muted-foreground">Sin logo</span>}
            </div>
            <div className="flex flex-col gap-2">
              <Button type="button" variant="outline" asChild>
                <label className="cursor-pointer">
                  <ImagePlus /> {shownLogo ? "Cambiar logo" : "Subir logo"}
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => { setRawLogo(e.target.files?.[0] ?? null); e.target.value = ""; }} />
                </label>
              </Button>
              {shownLogo && (
                <Button type="button" variant="ghost" size="sm" onClick={() => { setLogoFile(null); setForm({ ...form, logo_url: null }); }}>
                  <Trash2 /> Quitar logo
                </Button>
              )}
              <p className="text-xs text-muted-foreground">Solo 1 imagen cuadrada. Se ve en la portada, en la pestaña del navegador y en el ícono de las apps.</p>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-slogan">Slogan</Label>
            <Textarea id="set-slogan" rows={2} maxLength={MAX_SLOGAN} value={form.slogan} onChange={(e) => setForm({ ...form, slogan: e.target.value })} />
            <p className="text-right text-xs text-muted-foreground">{form.slogan.length}/{MAX_SLOGAN}</p>
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-chocolate">Fondo de la tienda</h2>
          <div
            className="h-32 w-full rounded-2xl border bg-background bg-cover bg-center"
            style={shownBg ? { backgroundImage: `url(${shownBg})` } : undefined}
            aria-label="Vista previa del fondo"
          >
            {!shownBg && <p className="grid h-full place-items-center text-xs text-muted-foreground">Fondo crema por defecto</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" asChild>
              <label className="cursor-pointer">
                <ImagePlus /> {shownBg ? "Cambiar fondo" : "Subir fondo"}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { pickBackground(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </Button>
            {shownBg && (
              <Button type="button" variant="ghost" size="sm" onClick={() => { setBgFile(null); setForm({ ...form, background_url: null }); }}>
                <Trash2 /> Restablecer fondo crema
              </Button>
            )}
          </div>
          <div className="rounded-2xl bg-secondary/60 p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-chocolate">Requisitos de la imagen</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>Formato JPG, PNG o WEBP.</li>
              <li>Peso máximo 800 KB (ideal menos de 500 KB).</li>
              <li>Tamaño sugerido 1920 × 1080 px, o 400 × 400 px si es un patrón que se repite.</li>
              <li>Tonos claros y suaves para que los textos se lean bien.</li>
              <li>Se aplica igual en todos los catálogos. Recuerda pulsar «Guardar cambios».</li>
            </ul>
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-chocolate">Borde de chocolate</h2>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={form.drip_enabled} onChange={(e) => setForm({ ...form, drip_enabled: e.target.checked })} />
            Mostrar el borde de chocolate en la portada
          </label>
          {form.drip_enabled && (
            <div className="grid gap-2 sm:grid-cols-2">
              {([["organico", "Chorreado clásico"], ["ondas", "Ondas suaves"]] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm({ ...form, drip_style: value })}
                  aria-pressed={form.drip_style === value}
                  className={`overflow-hidden rounded-2xl border-2 bg-background text-left ${form.drip_style === value ? "border-primary" : "border-border"}`}
                >
                  <ChocolateDrip className="h-12" variant={value} />
                  <span className="block px-3 py-2 text-sm font-semibold text-chocolate">{label}</span>
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-chocolate">Portada de la página principal</h2>
          {field("hero_badge", "Insignia superior", undefined, 60)}
          {field("hero_title", "Título principal", undefined, 120)}
          <p className="text-xs text-muted-foreground">El texto bajo el título es el slogan de arriba.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-chocolate">WhatsApp</h2>
          {field("whatsapp_number", "Número de WhatsApp", "Recibe los pedidos y es el botón de contacto del pie de página. Ej. 300 359 8288")}
          {field("instagram_handle", "Usuario de Instagram", "Sin @. Ej. chococeres", 30)}
        </section>
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-chocolate">Mensaje de anticipo y datos bancarios</h2>
          <div className="space-y-1.5">
            <Label htmlFor="set-payment">Mensaje al enviar el pedido</Label>
            <Textarea id="set-payment" rows={3} maxLength={400} value={form.payment_message} onChange={(e) => setForm({ ...form, payment_message: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-banks">Cuentas para transferir</Label>
            <Textarea id="set-banks" rows={4} maxLength={600} placeholder={"Nequi: 300 000 0000\nBancolombia ahorros: 000-000000-00\nA nombre de: ..."} value={form.bank_accounts} onChange={(e) => setForm({ ...form, bank_accounts: e.target.value })} />
            <p className="text-xs text-muted-foreground">Una cuenta por línea. Se muestran al cliente junto al mensaje.</p>
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-chocolate">Mensajes destacados de la portada</h2>
          {field("highlight_1", "Mensaje 1")}
          {field("highlight_2", "Mensaje 2")}
          {field("location", "Ubicación")}
        </section>
        <Button type="submit" disabled={save.isPending}>{save.isPending ? "Guardando..." : "Guardar cambios"}</Button>
      </form>
      <ToppingsManager />
      <LogoCropDialog
        file={rawLogo}
        onCancel={() => setRawLogo(null)}
        onDone={(logo, admin) => { setLogoFile(logo); setAdminIcon(admin); setRawLogo(null); }}
      />
    </div>
  );
}
