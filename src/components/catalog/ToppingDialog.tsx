import { Check } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Product } from "@/data/products";
import { formatCOP, type Topping, unitPrice } from "@/lib/order";
import { cn } from "@/lib/utils";

type Props = {
  product: Product;
  toppings: Topping[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (topping: Topping | undefined) => void;
};

const NONE = "__none";

export function ToppingDialog({ product, toppings, open, onOpenChange, onAdd }: Props) {
  const [choice, setChoice] = useState<string>("");
  const picked = toppings.find((t) => t.id === choice);
  const ready = choice !== "";

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setChoice(""); }}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-chocolate">Toppings</DialogTitle>
          <DialogDescription>Elige el relleno para {product.name}.</DialogDescription>
        </DialogHeader>
        <div role="radiogroup" aria-label="Rellenos" className="grid gap-2">
          {[{ id: NONE, name: "Sin relleno", price: 0 }, ...toppings].map((t) => {
            const active = choice === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setChoice(t.id)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left font-semibold transition-colors",
                  active ? "border-primary bg-primary/5 text-chocolate" : "border-border text-chocolate hover:border-primary/40",
                )}
              >
                <span className="flex items-center gap-2">
                  <span className={cn("grid size-5 place-items-center rounded-full border-2", active ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                    {active && <Check className="size-3" />}
                  </span>
                  {t.name}
                </span>
                <span className="text-sm text-muted-foreground">{t.price > 0 ? `+${formatCOP(t.price)}` : "+$0"}</span>
              </button>
            );
          })}
        </div>
        <Button
          variant="festive"
          className="h-12 w-full"
          disabled={!ready}
          onClick={() => { onAdd(picked); onOpenChange(false); setChoice(""); }}
        >
          Agregar al pedido · {formatCOP(unitPrice(product, picked))}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
