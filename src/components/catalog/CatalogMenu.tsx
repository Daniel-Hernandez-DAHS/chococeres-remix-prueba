import { Link } from "@tanstack/react-router";
import { BookOpen, ChevronDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CatalogSlug } from "@/data/catalogs";
import { useStoreCatalogs } from "@/lib/catalogs-db";

export function CatalogMenu({ current }: { current: CatalogSlug }) {
  const catalogs = useStoreCatalogs();
  const active = catalogs.find((c) => c.slug === current);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex h-14 items-center gap-2.5 rounded-full bg-primary px-8 font-display text-base font-semibold tracking-wide text-primary-foreground shadow-festive transition-transform hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
        <BookOpen className="size-5 text-primary-foreground/85" />
        Catálogo: <span className="font-bold">{active?.menuLabel}</span>
        <ChevronDown className="size-5 text-primary-foreground/85" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-60">
        <DropdownMenuLabel className="font-display">Elige un catálogo</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {catalogs.map((c) => (
          <DropdownMenuItem key={c.slug} asChild>
            {c.slug === "general" ? (
              <Link to="/" className={c.slug === current ? "font-semibold text-primary" : "text-chocolate"}>
                {c.menuLabel}
              </Link>
            ) : (
              <Link to="/$slug" params={{ slug: c.slug }} className={c.slug === current ? "font-semibold text-primary" : "text-chocolate"}>
                {c.menuLabel}
              </Link>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
