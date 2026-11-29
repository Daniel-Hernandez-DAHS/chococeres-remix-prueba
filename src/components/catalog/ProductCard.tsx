import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Product } from "@/data/products";
import { formatCOP, MAX_QTY_PER_PRODUCT, type Topping } from "@/lib/order";
import { cn } from "@/lib/utils";

import { ProductGallery } from "./ProductGallery";
import { QuantityControl } from "./QuantityControl";
import { ToppingDialog } from "./ToppingDialog";

type Props = {
  product: Product;
  quantity: number;
  /** Toppings enabled for this product; when there are any, "Agregar" asks for one. */
  toppings: Topping[];
  onChange: (qty: number) => void;
  onAddWithTopping: (topping: Topping | undefined, phrase: string | undefined) => void;
};

export function ProductCard({ product, quantity, toppings, onChange, onAddWithTopping }: Props) {
  const [open, setOpen] = useState(false);
  const hasToppings = toppings.length > 0 || !!product.phraseEnabled;
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-3xl border bg-card shadow-card transition-colors",
        quantity > 0 ? "border-primary/60" : "border-border",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <ProductGallery images={product.images?.length ? product.images : product.image ? [product.image] : []} alt={product.name} />
        {product.tag && (
          <span className="absolute left-3 top-3 rounded-full bg-card/95 px-3 py-1 font-display text-xs font-semibold text-primary">
            {product.tag}
          </span>
        )}
        {quantity > 0 && (
          <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground">
            {quantity}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-lg font-semibold leading-snug text-chocolate">{product.name}</h3>
        <p className="text-sm text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <span className="font-display text-xl font-semibold text-chocolate">{formatCOP(product.price)}</span>
          {hasToppings ? (
            <Button variant="festive" className="h-10 px-5" onClick={() => setOpen(true)} aria-label={`Agregar ${product.name}`}>
              <Plus /> Agregar
            </Button>
          ) : (
            <QuantityControl quantity={quantity} onChange={onChange} max={MAX_QTY_PER_PRODUCT} label={product.name} />
          )}
        </div>
      </div>
      {hasToppings && (
        <ToppingDialog product={product} toppings={toppings} open={open} onOpenChange={setOpen} onAdd={onAddWithTopping} />
      )}
    </article>
  );
}
