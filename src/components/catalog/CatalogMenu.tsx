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
import { type CatalogSlug, catalogs } from "@/data/catalogs";

export function CatalogMenu({ current }: { current: CatalogSlug }) {
  const active = catalogs.find((c) => c.slug === current);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 font-display text-base font-medium text-chocolate shadow-card transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <BookOpen className="size-4 text-primary" />
        Catálogo: <span className="text-primary">{active?.menuLabel}</span>
        <ChevronDown className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-60">
        <DropdownMenuLabel className="font-display">Elige un catálogo</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {catalogs.map((c) => (
          <DropdownMenuItem key={c.slug} asChild>
            <Link
              to={c.path}
              className={c.slug === current ? "font-semibold text-primary" : "text-chocolate"}
            >
              {c.menuLabel}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
