import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { ImagePlus, LogOut, Pencil, Plus, Trash2 } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";

import { BrandMark } from "@/components/catalog/BrandMark";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { catalogs } from "@/data/catalogs";
import { supabase } from "@/integrations/supabase/client";
import { formatCOP } from "@/lib/order";
import { adminProductsQuery, type DbProduct, slugify } from "@/lib/products-db";

export const Route = createFileRoute("/chocoadmin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Panel Chococeres" },
      { name: "description", content: "Panel privado para administrar los productos de Chococeres." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Panel Chococeres" },
      { property: "og:description", content: "Panel privado de Chococeres." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <Shell><p className="text-center text-muted-foreground">Cargando…</p></Shell>;
  if (!session) return <Shell><LoginCard /></Shell>;
  return <AdminGate userId={session.user.id} email={session.user.email ?? ""} />;
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex justify-center"><BrandMark /></div>
        {children}
      </div>
    </div>
  );
}

function LoginCard() {
  const { data: hasAdmin } = useQuery({
    queryKey: ["admin-exists"],
    queryFn: async () => {
      const { data } = await supabase.rpc("admin_exists");
      return !!data;
    },
  });
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error("Correo o contraseña incorrectos");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/chocoadmin` },
      });
      if (error) toast.error(error.message);
      else if (!data.session) toast.success("Revisa tu correo y confirma la cuenta para entrar.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl bg-card p-6 shadow-card">
      <h1 className="text-center text-2xl font-semibold text-chocolate">
        {mode === "login" ? "Entrar al panel" : "Crear cuenta de administración"}
      </h1>
      <div className="space-y-1.5">
        <Label htmlFor="email">Correo</Label>
        <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {mode === "login" ? "Entrar" : "Crear cuenta"}
      </Button>
      {hasAdmin === false && (
        <button type="button" className="w-full text-sm text-primary underline" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "¿Primera vez? Crea la cuenta de administración" : "Ya tengo cuenta"}
        </button>
      )}
    </form>
  );
}

function AdminGate({ userId, email }: { userId: string; email: string }) {
  const { data: isAdmin, isLoading } = useQuery({
    queryKey: ["is-admin", userId],
    queryFn: async () => {
      const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      return !!data;
    },
  });
  const qc = useQueryClient();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
  }
  if (isLoading) return <Shell><p className="text-center text-muted-foreground">Cargando…</p></Shell>;
  if (!isAdmin)
    return (
      <Shell>
        <div className="space-y-4 rounded-3xl bg-card p-6 text-center shadow-card">
          <p>La cuenta {email} no tiene permiso para administrar la tienda.</p>
          <Button variant="outline" onClick={signOut}>Salir</Button>
        </div>
      </Shell>
    );
  return <ProductsPanel email={email} onSignOut={signOut} />;
}

type Draft = {
  id?: string;
  name: string;
  description: string;
  price: string;
  tag: string;
  catalogs: string[];
  active: boolean;
  image_url: string | null;
  file: File | null;
};

const emptyDraft: Draft = { name: "", description: "", price: "", tag: "", catalogs: ["general"], active: true, image_url: null, file: null };

function ProductsPanel({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const qc = useQueryClient();
  const { data: products = [], isLoading } = useQuery(adminProductsQuery);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<string>("todos");

  const refresh = () => qc.invalidateQueries({ queryKey: ["products"] });

  const toggleActive = useMutation({
    mutationFn: async (p: DbProduct) => {
      const { error } = await supabase.from("products").update({ active: !p.active }).eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("No se pudo cambiar"),
  });

  const remove = useMutation({
    mutationFn: async (p: DbProduct) => {
      const { error } = await supabase.from("products").delete().eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Producto eliminado"); refresh(); },
    onError: () => toast.error("No se pudo eliminar"),
  });

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const price = Number(d.price.replace(/\D/g, ""));
      if (!d.name.trim()) throw new Error("Escribe el nombre");
      if (!price) throw new Error("Escribe el precio");
      if (d.catalogs.length === 0) throw new Error("Elige al menos un catálogo");
      let image_url = d.image_url;
      const id = d.id ?? `${slugify(d.name)}-${Date.now().toString(36)}`;
      if (d.file) {
        const ext = d.file.name.split(".").pop() ?? "jpg";
        const path = `${id}/${Date.now()}.${ext}`;
        const up = await supabase.storage.from("product-images").upload(path, d.file, { contentType: d.file.type });
        if (up.error) throw new Error("No se pudo subir la foto");
        const signed = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
        if (signed.error) throw new Error("No se pudo guardar la foto");
        image_url = signed.data.signedUrl;
      }
      const row = {
        name: d.name.trim(),
        description: d.description.trim(),
        price,
        tag: d.tag.trim() || null,
        catalogs: d.catalogs,
        active: d.active,
        image_url,
      };
      const res = d.id
        ? await supabase.from("products").update(row).eq("id", d.id)
        : await supabase.from("products").insert({ ...row, id, sort_order: products.length + 1 });
      if (res.error) throw new Error("No se pudo guardar");
    },
    onSuccess: () => { toast.success("Guardado"); setDraft(null); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const shown = filter === "todos" ? products : products.filter((p) => p.catalogs.includes(filter));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-4">
          <div>
            <h1 className="font-display text-xl font-semibold text-chocolate">Panel Chococeres</h1>
            <p className="text-xs text-muted-foreground">{email}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild><Link to="/">Ver tienda</Link></Button>
            <Button variant="ghost" size="sm" onClick={onSignOut}><LogOut /> Salir</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-6">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {[{ slug: "todos", menuLabel: "Todos" }, ...catalogs].map((c) => (
            <Button key={c.slug} size="sm" variant={filter === c.slug ? "default" : "outline"} onClick={() => setFilter(c.slug)}>
              {c.menuLabel}
            </Button>
          ))}
          <Button className="ml-auto" onClick={() => setDraft({ ...emptyDraft, catalogs: filter === "todos" ? ["general"] : [filter] })}>
            <Plus /> Nuevo producto
          </Button>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Cargando productos…</p>
        ) : (
          <ul className="grid gap-3">
            {shown.map((p) => (
              <li key={p.id} className={`flex items-center gap-4 rounded-2xl bg-card p-3 shadow-card ${p.active ? "" : "opacity-60"}`}>
                <div className="size-16 shrink-0 overflow-hidden rounded-xl">
                  <ProductImage src={p.image_url} alt={p.name} compact />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-chocolate">{p.name}</p>
                  <p className="text-sm font-semibold text-primary">{formatCOP(p.price)}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {p.catalogs.map((s) => catalogs.find((c) => c.slug === s)?.menuLabel ?? s).join(" · ")}
                  </p>
                </div>
                <label className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
                  <Switch checked={p.active} onCheckedChange={() => toggleActive.mutate(p)} aria-label="Mostrar en la tienda" />
                  {p.active ? "Visible" : "Oculto"}
                </label>
                <Button size="icon" variant="outline" aria-label="Editar" onClick={() =>
                  setDraft({ id: p.id, name: p.name, description: p.description, price: String(p.price), tag: p.tag ?? "", catalogs: p.catalogs, active: p.active, image_url: p.image_url, file: null })
                }>
                  <Pencil />
                </Button>
                <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={() => { if (confirm(`¿Eliminar "${p.name}"?`)) remove.mutate(p); }}>
                  <Trash2 />
                </Button>
              </li>
            ))}
            {shown.length === 0 && <p className="text-muted-foreground">No hay productos en este catálogo.</p>}
          </ul>
        )}
      </main>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {draft && (
            <form onSubmit={(e) => { e.preventDefault(); save.mutate(draft); }} className="space-y-4">
              <DialogHeader><DialogTitle>{draft.id ? "Editar producto" : "Nuevo producto"}</DialogTitle></DialogHeader>
              <label className="mx-auto block w-40 cursor-pointer">
                <div className="relative aspect-square overflow-hidden rounded-2xl">
                  <ProductImage src={draft.file ? URL.createObjectURL(draft.file) : draft.image_url} alt="Foto del producto" />
                  <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-chocolate/80 py-1.5 text-xs text-cream">
                    <ImagePlus className="size-3.5" /> {draft.image_url || draft.file ? "Cambiar foto" : "Subir foto"}
                  </span>
                </div>
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => setDraft({ ...draft, file: e.target.files?.[0] ?? null })} />
              </label>
              <div className="space-y-1.5">
                <Label htmlFor="p-name">Nombre</Label>
                <Input id="p-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-desc">Descripción corta</Label>
                <Textarea id="p-desc" rows={2} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="p-price">Precio (COP)</Label>
                  <Input id="p-price" inputMode="numeric" placeholder="30000" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-tag">Etiqueta (opcional)</Label>
                  <Input id="p-tag" placeholder="El favorito" value={draft.tag} onChange={(e) => setDraft({ ...draft, tag: e.target.value })} />
                </div>
              </div>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Catálogos donde aparece</legend>
                {catalogs.map((c) => (
                  <label key={c.slug} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={draft.catalogs.includes(c.slug)}
                      onCheckedChange={(v) =>
                        setDraft({ ...draft, catalogs: v ? [...draft.catalogs, c.slug] : draft.catalogs.filter((s) => s !== c.slug) })
                      }
                    />
                    {c.menuLabel}
                  </label>
                ))}
              </fieldset>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={draft.active} onCheckedChange={(v) => setDraft({ ...draft, active: v })} /> Visible en la tienda
              </label>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancelar</Button>
                <Button type="submit" disabled={save.isPending}>{save.isPending ? "Guardando…" : "Guardar"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
