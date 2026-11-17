import { Gift } from "lucide-react";

import { cn } from "@/lib/utils";

import { StarIcon } from "./Stars";

type Props = { src: string | null; alt: string; className?: string; compact?: boolean };

/** Foto del producto o, si aún no hay foto, un espacio decorado con los colores de la marca. */
export function ProductImage({ src, alt, className, compact = false }: Props) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        width={1024}
        height={1024}
        className={cn("h-full w-full object-cover", className)}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={cn("relative grid h-full w-full place-items-center overflow-hidden bg-kraft", className)}
    >
      {!compact && (
        <>
          <StarIcon className="absolute left-[14%] top-[18%] size-3 text-cream/80" />
          <StarIcon className="absolute right-[18%] top-[30%] size-2 text-cream/70" />
          <StarIcon className="absolute bottom-[20%] left-[30%] size-2 text-cream/70" />
        </>
      )}
      <span
        className={cn(
          "grid place-items-center rounded-full bg-caramel-gradient text-caramel-foreground",
          compact ? "size-7" : "size-16",
        )}
      >
        <Gift className={compact ? "size-3.5" : "size-7"} />
      </span>
    </div>
  );
}
