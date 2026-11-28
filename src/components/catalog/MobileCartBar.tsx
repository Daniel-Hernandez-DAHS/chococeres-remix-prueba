import { ChevronUp } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { type CartLine, formatCOP } from "@/lib/order";
import { cn } from "@/lib/utils";

type Props = { lines: CartLine[]; total: number; count: number };

export function MobileCartBar({ lines, total, count }: Props) {
  const [open, setOpen] = useState(false);
  if (count === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-t border-border bg-card shadow-bar lg:hidden">
      <div className={cn("grid transition-all duration-300", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <ul className="overflow-hidden px-5">
          {lines.map((l) => (
            <li key={l.key} className="flex justify-between gap-3 border-b border-border py-2 text-sm first:pt-4">
              <span className="truncate text-chocolate">
                {l.quantity} x {l.product.name}{l.topping ? ` + ${l.topping.name}` : ""}
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-chocolate">{formatCOP(l.subtotal)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 items-center gap-2 text-left"
          aria-expanded={open}
          aria-label="Ver productos del pedido"
        >
          <span className="grid size-9 place-items-center rounded-full bg-secondary font-display text-sm font-semibold text-chocolate">
            {count}
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-xs text-muted-foreground">{count === 1 ? "1 producto" : `${count} productos`}</span>
            <span className="font-display text-lg font-semibold text-chocolate">{formatCOP(total)}</span>
          </span>
          <ChevronUp className={cn("ml-1 size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
        <Button asChild variant="festive" className="h-11 px-5">
          <a href="#pedido" onClick={() => setOpen(false)}>
            Hacer pedido
          </a>
        </Button>
      </div>
    </div>
  );
}
