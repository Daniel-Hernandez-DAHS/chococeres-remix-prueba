import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import type { Session } from "@supabase/supabase-js";
import { ImagePlus, LogOut, Pencil, Plus, ShieldCheck, Trash2, UserPlus, UserRound } from "lucide-react";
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
import { OrdersPanel } from "@/components/admin/OrdersPanel";
import { PanelsDialog } from "@/components/admin/PanelsDialog";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { ReportsPanel } from "@/components/admin/ReportsPanel";
import { ClientsPanel } from "@/components/admin/ClientsPanel";
import { catalogsQuery } from "@/lib/catalogs-db";
import { toppingsQuery } from "@/lib/toppings";
import { supabase } from "@/integrations/supabase/client";
import { MIN_PASSWORD_LENGTH, newAdminSchema } from "@/lib/admin-rules";
import { createAdmin, deleteAdmin, listAdmins, requestPasswordReset, signInWithLogin } from "@/lib/admin.functions";
import { formatCOP } from "@/lib/order";
import { adminProductsQuery, type DbProduct, MAX_PRODUCT_IMAGES, slugify } from "@/lib/products-db";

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
      { name: "apple-mobile-web-app-title", content: "Chocoadmin" },
    ],
    links: [
      { rel: "manifest", href: "/manifest-admin.webmanifest" },
      { rel: "icon", href: "/api/public/app-icon/admin", type: "image/png" },
      { rel: "apple-touch-icon", href: "/api/public/app-icon/admin" },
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
  const signIn = useServerFn(signInWithLogin);
  const sendReset = useServerFn(requestPasswordReset);
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const res = await signIn({ data: { login, password } });
        if (!res.ok) toast.error("Usuario o contraseña incorrectos");
        else await supabase.auth.setSession({ access_token: res.access_token, refresh_token: res.refresh_token });
      } else {
        await sendReset({ data: { login, origin: window.location.origin } });
        toast.success("Si la cuenta existe, te enviamos un enlace a su correo para crear una nueva contraseña.");
        setMode("login");
      }
    } catch {
      toast.error("Algo salió mal, intenta de nuevo");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl bg-card p-6 shadow-card">
      <h1 className="text-center text-2xl font-semibold text-chocolate">
        {mode === "login" ? "Entrar al panel" : "Restablecer contraseña"}
      </h1>
      <div className="space-y-1.5">
        <Label htmlFor="login">Usuario o correo</Label>
        <Input id="login" autoComplete="username" autoCapitalize="none" required value={login} onChange={(e) => setLogin(e.target.value)} />
      </div>
      {mode === "login" && (
        <div className="space-y-1.5">
          <Label htmlFor="password">Contraseña</Label>
          <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
      )}
      <Button type="submit" className="w-full" disabled={busy}>
        {mode === "login" ? "Entrar" : "Enviar enlace a mi correo"}
      </Button>
      <button type="button" className="w-full text-sm text-primary underline" onClick={() => setMode(mode === "login" ? "reset" : "login")}>
        {mode === "login" ? "¿Olvidaste tu contraseña?" : "Volver a entrar"}
      </button>
    </form>
  );
}

function AdminGate({ userId, email }: { userId: string; email: string }) {
  const { data: roles, isLoading } = useQuery({
    queryKey: ["my-roles", userId],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      return (data ?? []).map((r) => r.role);
    },
  });
  const qc = useQueryClient();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
  }
  if (isLoading) return <Shell><p className="text-center text-muted-foreground">Cargando…</p></Shell>;
  const isAdmin = roles?.includes("admin") || roles?.includes("super_admin");
  if (!isAdmin)
    return (
      <Shell>
        <div className="space-y-4 rounded-3xl bg-card p-6 text-center shadow-card">
          <p>La cuenta {email} no tiene permiso para administrar la tienda.</p>
          <Button variant="outline" onClick={signOut}>Salir</Button>
        </div>
      </Shell>
    );
  return <ProductsPanel email={email} onSignOut={signOut} isSuperAdmin={!!roles?.includes("super_admin")} />;
}

function AccountsPanel() {
  const qc = useQueryClient();
  const fetchAdmins = useServerFn(listAdmins);
  const create = useServerFn(createAdmin);
  const remove = useServerFn(deleteAdmin);
  const { data: accounts = [], isLoading } = useQuery({ queryKey: ["admin-accounts"], queryFn: () => fetchAdmins() });
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [open, setOpen] = useState(false);

  const createMut = useMutation({
    mutationFn: async () => {
      const parsed = newAdminSchema.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Revisa los datos");
      const res = await create({ data: parsed.data });
      if (!res.ok) throw new Error(res.error);
    },
    onSuccess: () => {
      toast.success("Cuenta admin creada");
      setForm({ username: "", email: "", password: "" });
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["admin-accounts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeMut = useMutation({
    mutationFn: async (id: string) => {
      const res = await remove({ data: { userId: id } });
      if (!res.ok) throw new Error(res.error);
    },
    onSuccess: () => { toast.success("Cuenta eliminada"); qc.invalidateQueries({ queryKey: ["admin-accounts"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-chocolate">Cuentas de administración</h2>
          <p className="text-sm text-muted-foreground">Las cuentas admin pueden editar productos. Solo tú puedes crear o eliminar cuentas.</p>
        </div>
        <Button onClick={() => setOpen(true)}><UserPlus /> Nueva cuenta</Button>
      </div>
      {isLoading ? (
        <p className="text-muted-foreground">Cargando cuentas…</p>
      ) : (
        <ul className="grid gap-3">
          {accounts.map((a) => (
            <li key={a.id} className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-card">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-caramel-gradient text-caramel-foreground">
                {a.superAdmin ? <ShieldCheck className="size-5" /> : <UserRound className="size-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-chocolate">{a.username}</p>
                <p className="truncate text-xs text-muted-foreground">{a.email}</p>
              </div>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-chocolate">
                {a.superAdmin ? "Super admin" : "Admin"}
              </span>
              {!a.superAdmin && (
                <Button size="icon" variant="ghost" aria-label={`Eliminar ${a.username}`} onClick={() => { if (confirm(`¿Eliminar la cuenta "${a.username}"?`)) removeMut.mutate(a.id); }}>
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={(e) => { e.preventDefault(); createMut.mutate(); }} className="space-y-4">
            <DialogHeader><DialogTitle>Nueva cuenta admin</DialogTitle></DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="a-user">Usuario</Label>
              <Input id="a-user" autoCapitalize="none" placeholder="ej. ventas" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-email">Correo (para restablecer la contraseña)</Label>
              <Input id="a-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-pass">Contraseña</Label>
              <Input id="a-pass" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              <p className="text-xs text-muted-foreground">Mínimo {MIN_PASSWORD_LENGTH} caracteres.</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Creando…" : "Crear cuenta"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

type Draft = {
  id?: string;
  name: string;
  description: string;
  price: string;
  tag: string;
  catalogs: string[];
  toppingIds: string[];
  active: boolean;
  images: string[];
  originalImages: string[];
  files: File[];
  phraseEnabled: boolean;
  phraseMaxLength: number;
};

/** Storage path inside the product-images bucket for a signed photo link. */
function storagePath(url: string): string | null {
  const m = url.match(/\/object\/(?:sign|public)\/product-images\/([^?]+)/);
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}

async function removeStoredPhotos(urls: string[]) {
  const paths = urls.map(storagePath).filter((x): x is string => !!x);
  if (paths.length) await supabase.storage.from("product-images").remove(paths);
}

const emptyDraft: Draft = { name: "", description: "", price: "", tag: "", catalogs: ["general"], toppingIds: [], active: true, images: [], originalImages: [], files: [], phraseEnabled: false, phraseMaxLength: 30 };

function ProductsPanel({ email, onSignOut, isSuperAdmin }: { email: string; onSignOut: () => void; isSuperAdmin: boolean }) {
  const [tab, setTab] = useState<"productos" | "pedidos" | "clientes" | "reportes" | "configuracion" | "cuentas">("pedidos");
  const qc = useQueryClient();
  const { data: products = [], isLoading } = useQuery(adminProductsQuery);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<string>("todos");
  const [panelsOpen, setPanelsOpen] = useState(false);
  const { data: panelRows = [] } = useQuery(catalogsQuery);
  const catalogs = panelRows.map((c) => ({ slug: c.slug, menuLabel: c.menu_label, active: c.active }));
  const { data: allToppings = [] } = useQuery(toppingsQuery);
  const activeToppings = allToppings.filter((t) => t.active);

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
      await removeStoredPhotos(p.images?.length ? p.images : p.image_url ? [p.image_url] : []).catch(() => undefined);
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
      if (!Number.isInteger(d.phraseMaxLength) || d.phraseMaxLength < 1 || d.phraseMaxLength > 30) throw new Error("La frase debe permitir entre 1 y 30 caracteres");
      const id = d.id ?? `${slugify(d.name)}-${Date.now().toString(36)}`;
      const images = [...d.images];
      for (const [i, file] of d.files.entries()) {
        const ext = file.name.split(".").pop() ?? "jpg";
        const path = `${id}/${Date.now()}-${i}.${ext}`;
        const up = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
        if (up.error) throw new Error("No se pudo subir la foto");
        const signed = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
        if (signed.error) throw new Error("No se pudo guardar la foto");
        images.push(signed.data.signedUrl);
      }
      const image_url = images[0] ?? null;
      const row = {
        name: d.name.trim(),
        description: d.description.trim(),
        price,
        tag: d.tag.trim() || null,
        catalogs: d.catalogs,
        topping_ids: d.toppingIds,
        phrase_enabled: d.phraseEnabled,
        phrase_max_length: d.phraseMaxLength,
        active: d.active,
        image_url,
        images,
      };
      const res = d.id
        ? await supabase.from("products").update(row).eq("id", d.id)
        : await supabase.from("products").insert({ ...row, id, sort_order: products.length + 1 });
      if (res.error) throw new Error("No se pudo guardar");
      await removeStoredPhotos(d.originalImages.filter((u) => !images.includes(u))).catch(() => undefined);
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
        {(
          <div className="mb-6 inline-flex flex-wrap rounded-full bg-secondary p-1">
            {(isSuperAdmin ? (["pedidos", "clientes", "reportes", "productos", "configuracion", "cuentas"] as const) : (["pedidos", "clientes", "reportes", "productos", "configuracion"] as const)).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t ? "bg-card text-chocolate shadow-card" : "text-muted-foreground"}`}
              >
                {{ productos: "Productos", pedidos: "Pedidos", clientes: "Clientes", reportes: "Reportes", configuracion: "Configuración", cuentas: "Cuentas" }[t]}
              </button>
            ))}
          </div>
        )}
        {tab === "cuentas" && isSuperAdmin ? <AccountsPanel /> : tab === "pedidos" ? <OrdersPanel /> : tab === "clientes" ? <ClientsPanel /> : tab === "reportes" ? <ReportsPanel /> : tab === "configuracion" ? <SettingsPanel /> : (<>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {[{ slug: "todos", menuLabel: "Todos" }, ...catalogs].map((c) => (
            <Button key={c.slug} size="sm" variant={filter === c.slug ? "default" : "outline"} onClick={() => setFilter(c.slug)}>
              {c.menuLabel}
            </Button>
          ))}
          <Button size="sm" variant="secondary" onClick={() => setPanelsOpen(true)}><Pencil /> Editar paneles</Button>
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
                  setDraft({ id: p.id, name: p.name, description: p.description, price: String(p.price), tag: p.tag ?? "", catalogs: p.catalogs, toppingIds: p.topping_ids ?? [], active: p.active, images: p.images?.length ? p.images : p.image_url ? [p.image_url] : [], originalImages: p.images?.length ? p.images : p.image_url ? [p.image_url] : [], files: [], phraseEnabled: p.phrase_enabled, phraseMaxLength: p.phrase_max_length })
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
        </>)}
      </main>

      <PanelsDialog open={panelsOpen} onOpenChange={setPanelsOpen} />
      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {draft && (
            <form onSubmit={(e) => { e.preventDefault(); save.mutate(draft); }} className="space-y-4">
              <DialogHeader><DialogTitle>{draft.id ? "Editar producto" : "Nuevo producto"}</DialogTitle></DialogHeader>
              <PhotoPicker draft={draft} setDraft={setDraft} />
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
                    {c.menuLabel}{!c.active && <span className="text-xs text-muted-foreground">(oculto)</span>}
                  </label>
                ))}
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Rellenos</legend>
                {activeToppings.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No hay rellenos activos. Créalos en Configuración.</p>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground">Marca los rellenos que el cliente puede elegir para este producto.</p>
                    {activeToppings.map((t) => (
                      <label key={t.id} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={draft.toppingIds.includes(t.id)}
                          onCheckedChange={(v) =>
                            setDraft({ ...draft, toppingIds: v ? [...draft.toppingIds, t.id] : draft.toppingIds.filter((x) => x !== t.id) })
                          }
                        />
                        {t.name} <span className="text-xs text-muted-foreground">{t.price ? `+${formatCOP(t.price)}` : "+$0"}</span>
                      </label>
                    ))}
                  </>
                )}
              </fieldset>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={draft.phraseEnabled} onCheckedChange={(v) => setDraft({ ...draft, phraseEnabled: v === true })} />
                Permitir frase personalizada en chocolate
              </label>
              {draft.phraseEnabled && (
                <div className="ml-6 space-y-1.5">
                  <Label htmlFor="p-phrase-max">Máximo de caracteres (1 a 30)</Label>
                  <Input
                    id="p-phrase-max"
                    type="number"
                    min={1}
                    max={30}
                    step={1}
                    required
                    value={draft.phraseMaxLength}
                    onChange={(e) => setDraft({ ...draft, phraseMaxLength: e.target.value === "" ? 0 : Number(e.target.value) })}
                  />
                </div>
              )}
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

function PhotoPicker({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
  const total = draft.images.length + draft.files.length;
  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = draft.files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [draft.files]);

  const add = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    const room = MAX_PRODUCT_IMAGES - total;
    if (picked.length > room) toast.error(`Máximo ${MAX_PRODUCT_IMAGES} fotos por producto`);
    setDraft({ ...draft, files: [...draft.files, ...picked.slice(0, Math.max(room, 0))] });
  };
  const items = [
    ...draft.images.map((src, i) => ({ key: src, src, remove: () => setDraft({ ...draft, images: draft.images.filter((_, j) => j !== i) }), cover: () => setDraft({ ...draft, images: [src, ...draft.images.filter((_, j) => j !== i)] }) })),
    ...draft.files.map((f, i) => ({ key: `${f.name}-${i}`, src: previews[i] ?? null, remove: () => setDraft({ ...draft, files: draft.files.filter((_, j) => j !== i) }), cover: null })),
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Fotos ({total}/{MAX_PRODUCT_IMAGES})</span>
        <span className="text-xs text-muted-foreground">La primera es la portada</span>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {items.map((it, i) => (
          <div key={it.key} className="group relative aspect-square overflow-hidden rounded-xl">
            <ProductImage src={it.src} alt={`Foto ${i + 1}`} compact />
            {i === 0 && <span className="absolute left-1 top-1 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">Portada</span>}
            <button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={it.remove} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-card/90 text-chocolate">
              <Trash2 className="size-3.5" />
            </button>
            {i !== 0 && it.cover && (
              <button type="button" onClick={it.cover} className="absolute inset-x-0 bottom-0 bg-chocolate/80 py-0.5 text-[10px] text-cream">
                Hacer portada
              </button>
            )}
          </div>
        ))}
        {total < MAX_PRODUCT_IMAGES && (
          <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary">
            <span className="flex flex-col items-center gap-1 text-[11px]"><ImagePlus className="size-5" /> Agregar</span>
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>
    </div>
  );
}
