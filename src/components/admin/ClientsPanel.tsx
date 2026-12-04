import { useQuery } from "@tanstack/react-query";
import { Gift, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { buildDrawPool, CLIENT_MONTH_DAYS, MAX_DRAW_DAYS, summarizeClients, type ClientOrder, type ClientSummary } from "@/lib/clients";
import { formatCOP } from "@/lib/order";
import { ORDER_STATUSES, STATUS_LABELS, type OrderStatus } from "@/lib/orders";

const dateFormatter = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" });

function randomIndex(length: number): number {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return Math.floor(((value[0] ?? 0) / 4_294_967_296) * length);
}

/** Customer purchase history and random drawings, restricted by the admin order policies. */
export function ClientsPanel() {
  const [daysInput, setDaysInput] = useState("30");
  const [statuses, setStatuses] = useState<OrderStatus[]>([...ORDER_STATUSES]);
  const [winner, setWinner] = useState<ClientSummary | null>(null);
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", "clients"],
    queryFn: async (): Promise<ClientOrder[]> => {
      const since = new Date(Date.now() - MAX_DRAW_DAYS * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("orders")
        .select("id, customer_name, phone, status, total, created_at")
        .gte("created_at", since)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ClientOrder[];
    },
  });

  const now = useMemo(() => new Date(), [orders]);
  const monthClients = useMemo(() => summarizeClients(orders, CLIENT_MONTH_DAYS, now), [orders, now]);
  const days = Number(daysInput);
  const validDays = Number.isInteger(days) && days >= 1 && days <= MAX_DRAW_DAYS;
  const participants = useMemo(
    () => (validDays ? summarizeClients(orders, days, now, statuses) : []),
    [orders, days, validDays, now, statuses],
  );

  const drawPool = useMemo(() => buildDrawPool(participants), [participants]);

  function toggleStatus(status: OrderStatus, checked: boolean) {
    setStatuses((current) => checked ? [...current, status] : current.filter((item) => item !== status));
    setWinner(null);
  }

  function drawWinner() {
    if (!drawPool.length) return;
    setWinner(drawPool[randomIndex(drawPool.length)] ?? null);
  }

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-3xl border bg-card p-5 shadow-card">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-chocolate"><Users className="size-5 text-primary" /> Clientes</h2>
          <p className="mt-1 text-sm text-muted-foreground">Compras registradas durante los últimos {CLIENT_MONTH_DAYS} días.</p>
        </div>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Cargando clientes…</p>
        ) : monthClients.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay compras registradas en el último mes.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[620px] text-left text-sm">
              <caption className="sr-only">Clientes y compras de los últimos {CLIENT_MONTH_DAYS} días</caption>
              <thead className="bg-secondary text-chocolate">
                <tr>
                  <th className="px-4 py-3 font-semibold">Cliente</th>
                  <th className="px-4 py-3 font-semibold">Teléfono</th>
                  <th className="px-4 py-3 text-center font-semibold">Compras</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 text-right font-semibold">Última compra</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {monthClients.map((client) => (
                  <tr key={client.key}>
                    <td className="px-4 py-3 font-semibold text-chocolate">{client.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{client.phone}</td>
                    <td className="px-4 py-3 text-center">{client.purchases}</td>
                    <td className="px-4 py-3 text-right font-semibold text-primary">{formatCOP(client.total)}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground">{dateFormatter.format(new Date(client.lastPurchase))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-5 rounded-3xl border bg-card p-5 shadow-card">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-chocolate"><Gift className="size-5 text-primary" /> Sorteo de clientes</h2>
          <p className="mt-1 text-sm text-muted-foreground">Elige el período y los estados de los pedidos. Cada compra da una oportunidad de ganar.</p>
        </div>

        <div className="grid gap-5 md:grid-cols-[180px_1fr]">
          <div className="space-y-1.5">
            <Label htmlFor="draw-days">Días hacia atrás</Label>
            <Input
              id="draw-days"
              type="number"
              min={1}
              max={MAX_DRAW_DAYS}
              step={1}
              inputMode="numeric"
              value={daysInput}
              onChange={(event) => { setDaysInput(event.target.value); setWinner(null); }}
            />
            <p className="text-xs text-muted-foreground">Entre 1 y {MAX_DRAW_DAYS} días.</p>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Estados que participan</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-3">
              {ORDER_STATUSES.map((status) => (
                <label key={status} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={statuses.includes(status)} onCheckedChange={(checked) => toggleStatus(status, checked === true)} />
                  {STATUS_LABELS[status]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={drawWinner} disabled={!validDays || drawPool.length === 0}><Gift /> Realizar sorteo</Button>
          <p className="text-sm text-muted-foreground">
            {!validDays ? "Escribe un número de días válido." : statuses.length === 0 ? "Selecciona al menos un estado." : `${participants.length} ${participants.length === 1 ? "cliente" : "clientes"} · ${drawPool.length} ${drawPool.length === 1 ? "oportunidad" : "oportunidades"}.`}
          </p>
        </div>

        {winner && (
          <div className="rounded-2xl bg-secondary p-5 text-center" role="status" aria-live="polite">
            <p className="text-sm font-semibold text-muted-foreground">Cliente ganador</p>
            <p className="mt-1 font-display text-2xl font-semibold text-chocolate">{winner.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{winner.phone} · {winner.purchases} {winner.purchases === 1 ? "compra" : "compras"} · {formatCOP(winner.total)}</p>
          </div>
        )}
      </section>
    </div>
  );
}
