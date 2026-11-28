import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { catalogPath, catalogsQuery, type DbCatalog } from "@/lib/catalogs-db";
import { slugify } from "@/lib/products-db";

/** Slugs taken by other pages of the site. */
const RESERVED = ["chocoadmin", "reset-password", "api", "general"];

export function PanelsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const { data: panels = [] } = useQuery(catalogsQuery);
  const [name, setName] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["catalogs"] });

  const create = useMutation({
    mutationFn: async () => {
      const label = name.trim();
      if (!label) throw new Error("Escribe el nombre del panel");
      const slug = slugify(label).slice(0, 40);
      if (slug.length < 2 || RESERVED.includes(slug) || panels.some((p) => p.slug === slug)) throw new Error("Ya existe un panel con ese nombre");
      const { error } = await supabase.from("catalogs").insert({
        slug, menu_label: label.slice(0, 40), badge: label.slice(0, 60), heading: `${label}: detalles con sabor a chocolate`.slice(0, 120),
        section_title: label.slice(0, 60), order_title: `Pedido ${label} Chococeres`.slice(0, 80), sort_order: panels.length + 1,
      });
      if (error) throw new Error("No se pudo crear el panel");
    },
    onSuccess: () => { setName(""); toast.success("Panel creado"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const update = useMutation({
    mutationFn: async ({ slug, ...patch }: Partial<DbCatalog> & { slug: string }) => {
      const { error } = await supabase.from("catalogs").update(patch).eq("slug", slug);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("No se pudo guardar"),
  });
  const remove = useMutation({
    mutationFn: async (slug: string) => {
      const { error } = await supabase.from("catalogs").delete().eq("slug", slug);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Panel eliminado"); refresh(); },
    onError: () => toast.error("No se pudo eliminar"),
  });

  const text = (p: DbCatalog, key: "menu_label" | "badge" | "heading" | "section_title", label: string, max: number) => (
    <div className="space-y-1">
      <Label htmlFor={`${p.slug}-${key}`} className="text-xs">{label}</Label>
      <Input id={`${p.slug}-${key}`} defaultValue={p[key]} maxLength={max}
        onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== p[key]) update.mutate({ slug: p.slug, [key]: v }); }} />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar paneles</DialogTitle>
          <DialogDescription>Cada panel es un catálogo con su propio enlace y aparece en el menú de la tienda.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input placeholder="Nuevo panel (ej. San Valentín)" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="Nombre del nuevo panel" />
          <Button type="button" onClick={() => create.mutate()} disabled={create.isPending}><Plus /> Crear</Button>
        </div>
        <ul className="grid gap-3">
          {panels.map((p) => {
            const home = p.slug === "general";
            return (
              <li key={p.slug} className={`space-y-2 rounded-2xl border p-3 ${p.active ? "" : "opacity-60"}`}>
                <div className="flex items-center justify-between gap-2">
                  <a href={catalogPath(p.slug)} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1 truncate text-xs text-primary">
                    chococeres.lovable.app{catalogPath(p.slug)} <ExternalLink className="size-3 shrink-0" />
                  </a>
                  {home ? (
                    <span className="text-xs text-muted-foreground">Página principal</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Switch checked={p.active} aria-label={p.active ? `Ocultar ${p.menu_label}` : `Mostrar ${p.menu_label}`} onCheckedChange={(v) => update.mutate({ slug: p.slug, active: v })} />
                      <Button type="button" size="icon" variant="ghost" aria-label={`Eliminar ${p.menu_label}`}
                        onClick={() => { if (confirm(`¿Eliminar el panel "${p.menu_label}"? Los productos no se borran.`)) remove.mutate(p.slug); }}><Trash2 /></Button>
                    </div>
                  )}
                </div>
                {text(p, "menu_label", "Nombre en el menú", 40)}
                {!home && text(p, "badge", "Insignia de portada", 60)}
                {!home && text(p, "heading", "Título de portada", 120)}
                {text(p, "section_title", "Título de la sección de productos", 60)}
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">La insignia y el título de la página principal se cambian en Configuración.</p>
      </DialogContent>
    </Dialog>
  );
}
