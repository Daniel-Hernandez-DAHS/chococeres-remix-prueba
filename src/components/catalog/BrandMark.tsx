import { brand } from "@/data/brand";
import { useSiteSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** Muestra el logo si existe; si no, solo el nombre de la marca. */
export function BrandMark({ className, size = "lg" }: { className?: string; size?: "sm" | "lg" }) {
  const { logo_url } = useSiteSettings();
  if (logo_url) {
    return (
      <img
        src={logo_url}
        alt={brand.name}
        className={cn(
          "rounded-full object-contain",
          size === "lg" ? "size-28 md:size-32" : "size-10",
          className,
        )}
      />
    );
  }
  return (
    <span
      className={cn(
        "font-display font-semibold tracking-tight text-chocolate",
        size === "lg" ? "text-2xl" : "text-lg",
        className,
      )}
    >
      {brand.name}
    </span>
  );
}
