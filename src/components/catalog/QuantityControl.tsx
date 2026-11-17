import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

type Props = {
  quantity: number;
  onChange: (qty: number) => void;
  max: number;
  label: string;
};

export function QuantityControl({ quantity, onChange, max, label }: Props) {
  if (quantity === 0) {
    return (
      <Button variant="festive" className="h-10 px-5" onClick={() => onChange(1)} aria-label={`Agregar ${label}`}>
        <Plus /> Agregar
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2" role="group" aria-label={`Cantidad de ${label}`}>
      <Button variant="qty" size="qty" onClick={() => onChange(quantity - 1)} aria-label={`Quitar uno de ${label}`}>
        <Minus />
      </Button>
      <span key={quantity} className="w-7 animate-pop text-center font-display text-lg font-semibold tabular-nums text-chocolate" aria-live="polite">
        {quantity}
      </span>
      <Button
        variant="qtyAdd"
        size="qty"
        onClick={() => onChange(Math.min(max, quantity + 1))}
        disabled={quantity >= max}
        aria-label={`Agregar uno más de ${label}`}
      >
        <Plus />
      </Button>
    </div>
  );
}
