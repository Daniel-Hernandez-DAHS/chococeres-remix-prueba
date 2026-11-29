import { ShoppingBag, Trash2 } from "lucide-react";

import { type CartLine, formatCOP, unitPrice } from "@/lib/order";

import { ProductImage } from "./ProductImage";

type Props = {
  lines: CartLine[];
  total: number;
  onRemove: (id: string) => void;
};

export function OrderSummary({ lines, total, onRemove }: Props) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-card">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-chocolate">
        <ShoppingBag className="size-5 text-primary" /> Tu pedido
      </h2>

      {lines.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
          Aún no has elegido productos. Usa el botón <strong className="text-primary">Agregar</strong> en el catálogo.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {lines.map((l) => (
            <li key={l.key} className="flex items-center gap-3 py-3">
              <div className="size-12 shrink-0 overflow-hidden rounded-xl">
                <ProductImage src={l.product.image} alt={l.product.name} compact />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-chocolate">{l.product.name}</p>
                {l.topping && <p className="truncate text-xs font-semibold text-primary">+ {l.topping.name}</p>}
                {l.phrase && <p className="truncate text-xs italic text-muted-foreground">Frase: “{l.phrase}”</p>}
                <p className="text-xs text-muted-foreground">
                  {l.quantity} x {formatCOP(unitPrice(l.product, l.topping))}
                </p>
              </div>
              <span className="font-display text-sm font-semibold tabular-nums text-chocolate">
                {formatCOP(l.subtotal)}
              </span>
              <button
                type="button"
                onClick={() => onRemove(l.key)}
                className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                aria-label={`Quitar ${l.product.name}`}
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-baseline justify-between border-t-2 border-dashed border-border pt-4">
        <span className="font-display text-base font-medium text-muted-foreground">Total</span>
        <span className="font-display text-2xl font-semibold text-primary">{formatCOP(total)}</span>
      </div>
    </div>
  );
}
