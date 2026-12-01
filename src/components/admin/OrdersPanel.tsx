import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, parseISO, startOfMonth, startOfWeek,
} from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight, MapPin, MessageCircle, Minus, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { formatCOP, normalizePhone } from "@/lib/order";
import { type DbOrder, itemsTotal, type OrderItem, type OrderStatus, STATUS_LABELS } from "@/lib/orders";
import { adminProductsQuery } from "@/lib/products-db";
import { cn } from "@/lib/utils";

const ymd = (d: Date) => format(d, "yyyy-MM-dd");
const dotColor: Record<OrderStatus, string> = { pending: "bg-amber-500", confirmed: "bg-emerald-600", delivered: "bg-stone-400" };

export function OrdersPanel() {
  const qc = useQueryClient();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => new Date());
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const term = search.trim().replace(/[%,()]/g, "");
  const { data: found = [] } = useQuery({
    queryKey: ["orders", "search", term],
    enabled: term.length >= 2,
    queryFn: async (): Promise<DbOrder[]> => {
      const digits = term.replace(/\D/g, "");
      const or = digits.length >= 3 ? `customer_name.ilike.%${term}%,phone.ilike.%${digits}%` : `customer_name.ilike.%${term}%`;
      const { data, error } = await supabase.from("orders").select("*").or(or).order("delivery_date", { ascending: false }).limit(50);
      if (error) throw error;
      return data as unknown as DbOrder[];
    },
  });

  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const { data: orders = [] } = useQuery({
    queryKey: ["orders", ymd(gridStart), ymd(gridEnd)],
    queryFn: async (): Promise<DbOrder[]> => {
      const { data, error } = await supabase.from("orders").select("*")
        .gte("delivery_date", ymd(gridStart)).lte("delivery_date", ymd(gridEnd))
        .order("created_at");
      if (error) throw error;
      return data as unknown as DbOrder[];
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
    onError: () => toast.error("No se pudo cambiar el estado"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("orders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Pedido eliminado"); qc.invalidateQueries({ queryKey: ["orders"] }); },
    onError: () => toast.error("No se pudo eliminar"),
  });

  const inMonth = orders.filter((o) => isSameMonth(parseISO(o.delivery_date), month));
  const dayOrders = orders.filter((o) => o.delivery_date === ymd(selected));
  const searching = term.length >= 2;
  const base = searching ? found : dayOrders;
  const shown = filter === "all" ? base : base.filter((o) => o.status === filter);

  if (creating) {
    return <ManualOrderForm initialDate={selected} onClose={() => setCreating(false)} />;
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border bg-card p-4 shadow-card">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Button variant="ghost" size="icon" aria-label="Mes anterior" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button>
          <h2 className="font-display text-lg font-semibold capitalize text-chocolate">{format(month, "MMMM yyyy", { locale: es })}</h2>
          <Button variant="ghost" size="icon" aria-label="Mes siguiente" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button>
        </div>
        <div className="mb-3 grid grid-cols-3 gap-2 text-center text-xs">
          <Stat label="Pedidos del mes" value={inMonth.length} />
          <Stat label="Pendientes" value={inMonth.filter((o) => o.status === "pending").length} className="text-amber-700" />
          <Stat label="Confirmados" value={inMonth.filter((o) => o.status === "confirmed").length} className="text-emerald-700" />
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-muted-foreground">
          {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => <span key={i}>{d}</span>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {eachDayOfInterval({ start: gridStart, end: gridEnd }).map((day) => {
            const list = orders.filter((o) => o.delivery_date === ymd(day));
            const active = isSameDay(day, selected);
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelected(day)}
                aria-label={`${format(day, "d 'de' MMMM", { locale: es })}, ${list.length} pedidos`}
                className={cn(
                  "flex h-12 flex-col items-center justify-center rounded-xl text-sm",
                  !isSameMonth(day, month) && "opacity-40",
                  active ? "bg-primary text-primary-foreground" : "hover:bg-secondary",
                )}
              >
                {format(day, "d")}
                <span className="mt-0.5 flex gap-0.5">
                  {(["pending", "confirmed", "delivered"] as const).filter((s) => list.some((o) => o.status === s)).map((s) => (
                    <span key={s} className={cn("size-1.5 rounded-full", dotColor[s], active && "ring-1 ring-primary-foreground")} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-display text-lg font-semibold capitalize text-chocolate">
          {format(selected, "EEEE d 'de' MMMM", { locale: es })}
        </h3>
        <Button onClick={() => setCreating(true)}><Plus /> Pedido manual</Button>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Filtrar por nombre o teléfono" placeholder="Filtrar por nombre o teléfono (todas las fechas)" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>
      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "confirmed", "delivered"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>
            {f === "all" ? `Todas (${base.length})` : STATUS_LABELS[f]}
          </Button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-3xl border border-dashed p-8 text-center text-sm text-muted-foreground">{searching ? "No hay pedidos con ese nombre o teléfono." : "No hay pedidos para este día."}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((o) => (
            <OrderCard key={o.id} order={o} onStatus={(status) => setStatus.mutate({ id: o.id, status })} onDelete={() => {
              if (confirm(`¿Eliminar el pedido de ${o.customer_name || o.phone}?`)) remove.mutate(o.id);
            }} />
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div className="rounded-2xl bg-secondary px-2 py-2">
      <p className={cn("font-display text-xl font-semibold text-chocolate", className)}>{value}</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}

function OrderCard({ order: o, onStatus, onDelete }: { order: DbOrder; onStatus: (s: OrderStatus) => void; onDelete: () => void }) {
  const delivered = o.status === "delivered";
  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-3xl border-2 bg-card p-4 shadow-card",
        o.status === "pending" && "border-amber-400",
        o.status === "confirmed" && "border-emerald-500",
        delivered && "border-stone-200 bg-stone-100 text-stone-500 opacity-80 shadow-none",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            {o.source === "manual" ? "Pedido manual" : "Tienda web"} · Entrega {format(parseISO(o.delivery_date), "d MMM yyyy", { locale: es })}
          </p>
          <h4 className={cn("truncate font-display text-lg font-semibold", delivered ? "text-stone-500" : "text-chocolate")}>
            {o.customer_name || "Sin nombre"}
          </h4>
        </div>
        <Button variant="ghost" size="icon" aria-label="Eliminar pedido" onClick={onDelete}><Trash2 /></Button>
      </div>
      <a
        href={`https://wa.me/57${o.phone}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-fit items-center gap-2 rounded-full bg-whatsapp px-3 py-1.5 text-sm font-semibold text-white"
      >
        <MessageCircle className="size-4" /> Chatear · {o.phone}
      </a>
      <ul className="text-sm">
        {o.items.map((i, idx) => <li key={idx}>{i.quantity} x {i.name} <span className="text-muted-foreground">({formatCOP(i.price)})</span></li>)}
      </ul>
      <p className="font-display font-semibold">Total: {formatCOP(o.total)}</p>
      {(o.address || o.references_note) && (
        <p className="flex gap-1 text-sm"><MapPin className="mt-0.5 size-4 shrink-0" /> {[o.address, o.references_note].filter(Boolean).join(" · ")}</p>
      )}
      {o.filling && <p className="text-sm">Relleno o color: {o.filling}</p>}
      {o.gift_note && <p className="text-sm italic">Tarjeta: “{o.gift_note}”</p>}
      {o.notes && <p className="rounded-xl bg-secondary px-3 py-2 text-xs">Interno: {o.notes}</p>}
      <div className="mt-auto grid grid-cols-3 gap-1.5 pt-1" role="group" aria-label="Estado del pedido">
        {(["pending", "confirmed", "delivered"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={o.status === s}
            onClick={() => onStatus(s)}
            className={cn(
              "rounded-full border px-2 py-2 text-xs font-semibold leading-tight transition-colors",
              o.status === s
                ? s === "pending" ? "border-amber-500 bg-amber-500 text-white"
                  : s === "confirmed" ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-stone-500 bg-stone-500 text-white"
                : "bg-card text-muted-foreground hover:bg-secondary",
            )}
          >
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>
    </article>
  );
}

function ManualOrderForm({ initialDate, onClose }: { initialDate: Date; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery(adminProductsQuery);
  const [f, setF] = useState({ name: "", phone: "", date: ymd(initialDate), address: "", references: "", giftNote: "", notes: "" });
  const [items, setItems] = useState<OrderItem[]>([]);
  const [pick, setPick] = useState("");
  const total = useMemo(() => itemsTotal(items), [items]);

  const addItem = (id: string) => {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    setItems((list) => list.some((i) => i.name === p.name)
      ? list.map((i) => (i.name === p.name ? { ...i, quantity: Math.min(50, i.quantity + 1) } : i))
      : [...list, { name: p.name, quantity: 1, price: p.price }]);
    setPick("");
  };

  const save = useMutation({
    mutationFn: async () => {
      const phone = normalizePhone(f.phone);
      if (!f.name.trim()) throw new Error("Escribe el nombre del cliente");
      if (!/^\d{10}$/.test(phone)) throw new Error("Escribe un teléfono de 10 dígitos");
      if (!f.date) throw new Error("Elige la fecha de entrega");
      if (items.length === 0) throw new Error("Agrega al menos un producto");
      const notes = f.notes.trim();
      const { error } = await supabase.from("orders").insert({
        source: "manual", status: "pending", customer_name: f.name.trim().slice(0, 60), phone,
        address: f.address.trim().slice(0, 150), references_note: f.references.trim().slice(0, 200),
        delivery_date: f.date, items, total, gift_note: f.giftNote.trim().slice(0, 200),
        notes: notes.slice(0, 300), title: "Pedido manual",
      });
      if (error) throw new Error("No se pudo guardar el pedido");
    },
    onSuccess: () => { toast.success("Pedido guardado"); qc.invalidateQueries({ queryKey: ["orders"] }); onClose(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const input = (key: keyof typeof f, label: string, props: Record<string, unknown> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`mo-${key}`}>{label}</Label>
      <Input id={`mo-${key}`} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props} />
    </div>
  );

  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }} className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" size="icon" aria-label="Volver a la agenda" onClick={onClose}><ChevronLeft /></Button>
        <h2 className="font-display text-xl font-semibold text-chocolate">Nuevo pedido manual</h2>
      </div>

      <section className="space-y-3 rounded-3xl border bg-card p-4 shadow-card">
        <h3 className="font-display font-semibold text-chocolate">Datos del cliente</h3>
        {input("name", "Nombre completo", { maxLength: 60 })}
        {input("phone", "Teléfono", { type: "tel", inputMode: "tel", placeholder: "300 123 4567" })}
      </section>

      <section className="space-y-3 rounded-3xl border bg-card p-4 shadow-card">
        <h3 className="font-display font-semibold text-chocolate">Entrega</h3>
        {input("date", "Fecha", { type: "date" })}
        {input("address", "Dirección", { maxLength: 150 })}
        {input("references", "Referencias", { maxLength: 200 })}
      </section>

      <section className="space-y-3 rounded-3xl border bg-card p-4 shadow-card">
        <h3 className="font-display font-semibold text-chocolate">Pedido</h3>
        {items.map((i, idx) => (
          <div key={i.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <div className="min-w-0">
              <p className="truncate font-semibold">{i.name}</p>
              <p className="text-xs text-muted-foreground">{formatCOP(i.price)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="icon" aria-label={`Quitar uno de ${i.name}`}
                onClick={() => setItems((l) => l.flatMap((x, j) => j !== idx ? [x] : x.quantity > 1 ? [{ ...x, quantity: x.quantity - 1 }] : []))}><Minus /></Button>
              <span className="w-6 text-center font-semibold tabular-nums">{i.quantity}</span>
              <Button type="button" variant="outline" size="icon" aria-label={`Agregar uno más de ${i.name}`}
                onClick={() => setItems((l) => l.map((x, j) => j === idx ? { ...x, quantity: Math.min(50, x.quantity + 1) } : x))}><Plus /></Button>
            </div>
          </div>
        ))}
        <Select value={pick} onValueChange={addItem}>
          <SelectTrigger aria-label="Agregar producto" className="w-full"><SelectValue placeholder="+ Agregar producto" /></SelectTrigger>
          <SelectContent className="max-h-72">
            {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} · {formatCOP(p.price)}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="space-y-1.5">
          <Label htmlFor="mo-gift">Dedicatoria</Label>
          <Textarea id="mo-gift" rows={2} maxLength={200} value={f.giftNote} onChange={(e) => setF({ ...f, giftNote: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mo-notes">Comentarios (uso interno)</Label>
          <Textarea id="mo-notes" rows={2} maxLength={250} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          <p className="text-xs text-muted-foreground">No lo ve el cliente.</p>
        </div>
      </section>

      <div className="flex items-center justify-between rounded-3xl bg-chocolate p-4 text-chocolate-foreground">
        <span className="font-display text-lg font-semibold">Total {formatCOP(total)}</span>
        <Button type="submit" variant="secondary" disabled={save.isPending}>{save.isPending ? "Guardando..." : "Guardar pedido"}</Button>
      </div>
    </form>
  );
}
