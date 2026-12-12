import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { formatCOP } from "@/lib/order";
import { ORDER_STATUSES, STATUS_LABELS } from "@/lib/orders";
import {
  PERIOD_LABELS, periodRange, REPORT_PERIODS, shiftAnchor, summarizeReport,
  type ReportOrder, type ReportPeriod, type ReportSummary, orderDate } from "@/lib/reports";

const longDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric" });
const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });
const monthName = new Intl.DateTimeFormat("es-CO", { month: "long" });
const monthYear = new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric" });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const parse = (s: string) => new Date(`${s}T12:00:00`);

function periodTitle(period: ReportPeriod, range: { start: string; end: string }): string {
  const a = parse(range.start), b = parse(range.end);
  if (period === "day") return cap(longDate.format(a));
  if (period === "month") return cap(monthYear.format(a));
  if (period === "year") return String(a.getFullYear());
  return `${shortDate.format(a)} – ${shortDate.format(b)} ${b.getFullYear()}`;
}

const PREV_LABEL: Record<ReportPeriod, string> = { day: "el día anterior", week: "la semana anterior", fortnight: "la quincena anterior", month: "", year: "el año anterior" };
const shortMoney = (n: number) => n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1).replace(".0", "")}M` : n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`;

/** Sales reports by period from the orders table (delivery date), with Excel export. */
export function ReportsPanel() {
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [anchor, setAnchor] = useState(() => new Date());
  const [includePending, setIncludePending] = useState(false);
  const range = periodRange(period, anchor);
  const prevRange = periodRange(period, shiftAnchor(period, anchor, -1));

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", "reports", prevRange.start, range.end],
    queryFn: async (): Promise<ReportOrder[]> => {
      const { data, error } = await supabase.from("orders")
        .select("id, status, delivery_date, total, items, customer_name, phone, address, references_note, gift_note, notes, source, created_at")
        .gte("created_at", new Date(`${prevRange.start}T00:00:00`).toISOString())
        .lte("created_at", new Date(`${range.end}T23:59:59.999`).toISOString())
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as unknown as ReportOrder[];
    },
  });

  const report = useMemo(() => summarizeReport(orders, period, range, includePending), [orders, period, range.start, range.end, includePending]);
  const prev = useMemo(() => summarizeReport(orders, period, prevRange, includePending), [orders, period, prevRange.start, prevRange.end, includePending]);
  const change = prev.sales > 0 ? Math.round(((report.sales - prev.sales) / prev.sales) * 100) : null;
  const prevLabel = period === "month" ? monthName.format(parse(prevRange.start)) : PREV_LABEL[period];
  const maxBar = Math.max(1, ...report.series.map((b) => b.sales));
  const peak = report.series.reduce((best, b) => (b.sales > (best?.sales ?? 0) ? b : best), undefined as ReportSummary["series"][number] | undefined);
  const toppingTotal = report.toppings.reduce((s, t) => s + t.units, 0);

  async function exportExcel() {
    try {
      const XLSX = await import("xlsx");
      const inRange = orders.filter((o) => orderDate(o) >= range.start && orderDate(o) <= range.end);
      const wb = XLSX.utils.book_new();
      const title = periodTitle(period, range);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
        ["Reporte Chococeres", title],
        ["Ventas incluidas", includePending ? "Confirmados, entregados y pendientes" : "Solo confirmados y entregados"],
        ["Ventas totales (COP)", report.sales],
        ["Total de pedidos", report.totalOrders],
        ...ORDER_STATUSES.map((s) => [STATUS_LABELS[s], report.counts[s]]),
      ]), "Resumen");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(inRange.map((o) => ({
        "Fecha de pedido": orderDate(o), "Fecha de entrega": o.delivery_date, Estado: STATUS_LABELS[o.status] ?? o.status, Cliente: o.customer_name, Teléfono: o.phone,
        Dirección: o.address, Referencias: o.references_note,
        Productos: (o.items ?? []).map((i) => `${i.quantity} x ${i.name}`).join("; "),
        Dedicatoria: o.gift_note, "Notas internas": o.notes, "Total (COP)": o.total, Origen: o.source === "manual" ? "Manual" : "Tienda",
      }))), "Pedidos");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.products.map((p, i) => ({ Puesto: i + 1, Producto: p.name, Unidades: p.units, "Ventas (COP)": p.revenue }))), "Productos");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.toppings.map((t) => ({ Relleno: t.name, Unidades: t.units, Porcentaje: toppingTotal ? `${Math.round((t.units / toppingTotal) * 100)}%` : "0%" }))), "Rellenos");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.series.map((b) => ({ Período: b.label, Pedidos: b.orders, "Ventas (COP)": b.sales }))), "Ventas en el tiempo");
      XLSX.writeFile(wb, `reporte-chococeres-${range.start}_${range.end}.xlsx`);
    } catch {
      toast.error("No se pudo generar el archivo de Excel");
    }
  }

  const chip = (active: boolean) => `rounded-full px-3.5 py-2 text-sm font-semibold transition ${active ? "bg-chocolate text-chocolate-foreground" : "border border-border bg-card text-chocolate"}`;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {REPORT_PERIODS.map((p) => (
          <button key={p} type="button" className={chip(period === p)} onClick={() => setPeriod(p)}>{PERIOD_LABELS[p]}</button>
        ))}
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <button type="button" aria-label="Período anterior" onClick={() => setAnchor(shiftAnchor(period, anchor, -1))} className="grid size-11 place-items-center rounded-full border border-border bg-card text-chocolate"><ChevronLeft className="size-5" /></button>
        <p className="truncate text-center font-display text-xl font-semibold text-chocolate">{periodTitle(period, range)}</p>
        <button type="button" aria-label="Período siguiente" onClick={() => setAnchor(shiftAnchor(period, anchor, 1))} className="grid size-11 place-items-center rounded-full border border-border bg-card text-chocolate"><ChevronRight className="size-5" /></button>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1 text-sm">
        <button type="button" onClick={() => setIncludePending(false)} className={`rounded-full px-3 py-2 ${!includePending ? "bg-card font-semibold text-chocolate shadow-card" : "text-muted-foreground"}`}>Solo efectivas (Confirmados + Entregados)</button>
        <button type="button" onClick={() => setIncludePending(true)} className={`rounded-full px-3 py-2 ${includePending ? "bg-card font-semibold text-chocolate shadow-card" : "text-muted-foreground"}`}>Incluir pendientes</button>
      </div>

      <button type="button" onClick={exportExcel} disabled={isLoading} className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-chocolate py-3 font-semibold text-chocolate disabled:opacity-50">
        <Download className="size-4" /> Exportar a Excel
      </button>

      <section className="rounded-3xl bg-primary p-6 text-primary-foreground shadow-card">
        <p className="text-sm opacity-85">Ventas totales</p>
        <p className="mt-1 font-display text-4xl font-semibold">{formatCOP(report.sales)} <span className="text-base font-medium">COP</span></p>
        {change !== null && (
          <span className="mt-3 inline-block rounded-full bg-white/20 px-3 py-1 text-sm">{change >= 0 ? "+" : ""}{change}% vs. {prevLabel}</span>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-xl font-semibold text-chocolate">Pedidos por estado</h2>
          <span className="text-sm text-muted-foreground">{report.totalOrders} pedidos</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {ORDER_STATUSES.map((s) => (
            <div key={s} className="rounded-2xl border border-border bg-card p-4">
              <p className="font-display text-3xl font-semibold text-chocolate">{report.counts[s]}</p>
              <p className="mt-1 text-xs leading-tight text-muted-foreground">{STATUS_LABELS[s]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5">
        <h2 className="font-display text-xl font-semibold text-chocolate">Ventas en el tiempo</h2>
        <div className="mt-6 flex h-48 items-end gap-1.5 overflow-x-auto">
          {report.series.map((b) => {
            const isPeak = peak?.key === b.key;
            return (
              <div key={b.key} className="flex h-full min-w-6 flex-1 flex-col items-center justify-end gap-1" title={`${b.label}: ${formatCOP(b.sales)} · ${b.orders} pedidos`}>
                {b.sales > 0 && report.series.length <= 16 && <span className={`text-[11px] ${isPeak ? "font-semibold text-primary" : "text-muted-foreground"}`}>{shortMoney(b.sales)}</span>}
                <div className={`w-full rounded-t-xl ${isPeak ? "bg-primary" : "bg-kraft"}`} style={{ height: `${Math.max(2, (b.sales / maxBar) * 75)}%` }} />
                <span className="whitespace-nowrap text-[11px] text-muted-foreground">{b.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-chocolate">Top productos</h2>
        <div className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
          {report.products.length === 0 && <p className="p-5 text-sm text-muted-foreground">Sin ventas en este período.</p>}
          {report.products.slice(0, 10).map((p, i) => (
            <div key={p.name} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 px-5 py-4">
              <span className={`font-display text-xl font-semibold ${i === 0 ? "text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
              <div className="min-w-0"><p className="truncate text-chocolate">{p.name}</p><p className="text-sm text-muted-foreground">{p.units} uds</p></div>
              <span className="font-semibold text-chocolate">{formatCOP(p.revenue)}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-chocolate">Rellenos favoritos</h2>
        <div className="space-y-4 rounded-3xl border border-border bg-card p-5">
          {report.toppings.length === 0 && <p className="text-sm text-muted-foreground">Ningún relleno vendido en este período.</p>}
          {report.toppings.map((t, i) => {
            const pct = toppingTotal ? Math.round((t.units / toppingTotal) * 100) : 0;
            return (
              <div key={t.name}>
                <div className="mb-1.5 flex justify-between text-chocolate"><span>{t.name}</span><span className="font-semibold">{pct}%</span></div>
                <div className="h-2.5 rounded-full bg-secondary"><div className="h-full rounded-full bg-chocolate" style={{ width: `${pct}%`, opacity: Math.max(0.35, 1 - i * 0.2) }} /></div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
