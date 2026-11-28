import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { formatCOP } from "@/lib/order";
import { type DbTopping, toppingsQuery } from "@/lib/toppings";

const toPrice = (v: string) => Math.min(1_000_000, Number(v.replace(/\D/g, "")) || 0);

export function ToppingsManager() {
  const qc = useQueryClient();
  const { data: toppings = [] } = useQuery(toppingsQuery);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["toppings"] });

  const add = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Escribe el nombre del relleno");
      const { error } = await supabase.from("toppings").insert({ name: name.trim().slice(0, 40), price: toPrice(price), sort_order: toppings.length + 1 });
      if (error) throw new Error("No se pudo agregar");
    },
    onSuccess: () => { setName(""); setPrice(""); toast.success("Relleno agregado"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const update = useMutation({
    mutationFn: async ({ id, ...patch }: Partial<DbTopping> & { id: string }) => {
      const { error } = await supabase.from("toppings").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("No se pudo guardar"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("toppings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Relleno eliminado"); refresh(); },
    onError: () => toast.error("No se pudo eliminar"),
  });

  return (
    <section className="space-y-3 rounded-3xl border bg-card p-5 shadow-card">
      <div>
        <h2 className="font-display text-lg font-semibold text-chocolate">Rellenos (toppings)</h2>
        <p className="text-xs text-muted-foreground">El valor se suma al precio del producto. Los pausados no se muestran en la tienda.</p>
      </div>
      <ul className="grid gap-2">
        {toppings.map((t) => (
          <li key={t.id} className={`grid grid-cols-[minmax(0,1fr)_6.5rem_auto_auto] items-center gap-2 ${t.active ? "" : "opacity-60"}`}>
            <Input aria-label="Nombre del relleno" defaultValue={t.name} maxLength={40}
              onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== t.name) update.mutate({ id: t.id, name: v }); }} />
            <Input aria-label={`Valor de ${t.name}`} inputMode="numeric" defaultValue={t.price ? String(t.price) : "0"}
              onBlur={(e) => { const v = toPrice(e.target.value); if (v !== t.price) update.mutate({ id: t.id, price: v }); }} />
            <Switch checked={t.active} aria-label={t.active ? `Pausar ${t.name}` : `Activar ${t.name}`} onCheckedChange={(v) => update.mutate({ id: t.id, active: v })} />
            <Button type="button" size="icon" variant="ghost" aria-label={`Eliminar ${t.name}`}
              onClick={() => { if (confirm(`¿Eliminar el relleno "${t.name}"?`)) remove.mutate(t.id); }}><Trash2 /></Button>
          </li>
        ))}
        {toppings.length === 0 && <p className="text-sm text-muted-foreground">Aún no hay rellenos.</p>}
      </ul>
      <div className="grid grid-cols-[minmax(0,1fr)_6.5rem_auto] gap-2 border-t pt-3">
        <Input placeholder="Nuevo relleno (ej. Nutella)" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="Nombre del nuevo relleno" />
        <Input placeholder="Valor" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Valor del nuevo relleno" />
        <Button type="button" onClick={() => add.mutate()} disabled={add.isPending}><Plus /> Agregar</Button>
      </div>
      {price && <p className="text-xs text-muted-foreground">Se sumará {formatCOP(toPrice(price))} al producto.</p>}
    </section>
  );
}
