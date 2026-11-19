import { ChevronDown, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { brand } from "@/data/brand";
import { type Catalog, getCatalog } from "@/data/catalogs";

import { BrandMark } from "./BrandMark";
import { CatalogMenu } from "./CatalogMenu";
import { ChocolateDrip } from "./ChocolateDrip";
import { StarField, StarIcon } from "./Stars";

export function Hero({ catalog = getCatalog("general") }: { catalog?: Catalog }) {
  return (
    <header className="relative isolate overflow-hidden bg-background">
      {brand.heroImage && (
        <>
          <img
            src={brand.heroImage}
            alt=""
            className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center]"
          />
          <div className="absolute inset-0 -z-10 bg-hero-fade" />
        </>
      )}
      <ChocolateDrip className="h-14 md:h-20" />
      <StarField />
      <div className="relative z-10 mx-auto flex max-w-6xl justify-end px-5 pt-2">
        <CatalogMenu current={catalog.slug} />
      </div>

      <div className="mx-auto flex min-h-[80svh] max-w-3xl flex-col items-center justify-center px-5 pb-16 pt-8 text-center md:min-h-[72vh]">
        <BrandMark className="mb-6 text-3xl md:text-4xl" />

        <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 font-display text-sm font-medium text-primary-foreground">
          <StarIcon className="size-3.5" /> {catalog.badge}
        </p>

        <h1 className="text-4xl font-semibold leading-[1.05] text-chocolate sm:text-5xl md:text-6xl">
          {catalog.heading}
        </h1>

        <p className="mt-4 max-w-md text-lg text-foreground/80">{brand.tagline}.</p>

        <ul className="mt-5 flex flex-wrap justify-center gap-2 text-sm font-semibold text-chocolate">
          <li className="rounded-full border border-border bg-card px-3 py-1">Frases personalizadas</li>
          <li className="rounded-full border border-border bg-card px-3 py-1">Chocolates rellenos</li>
          <li className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1">
            <MapPin className="size-3.5 text-primary" /> {brand.location}
          </li>
        </ul>

        <div className="mt-8">
          <Button asChild variant="festive" size="xl">
            <a href="#catalogo">
              Ver catálogo <ChevronDown />
            </a>
          </Button>
        </div>
      </div>
      <div className="stitch-border" />
    </header>
  );
}
