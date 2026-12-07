import { MapPin } from "lucide-react";

import { brand } from "@/data/brand";
import { normalizeDripStyle } from "@/lib/drip";
import { useSiteSettings } from "@/lib/settings";
import type { Catalog } from "@/data/catalogs";

import { BrandMark } from "./BrandMark";
import { CatalogMenu } from "./CatalogMenu";
import { ChocolateDrip } from "./ChocolateDrip";
import { StarField, StarIcon } from "./Stars";

export function Hero({ catalog }: { catalog: Catalog }) {
  const settings = useSiteSettings();
  const isHome = catalog.slug === "general";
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
      {settings.drip_enabled && (
        <ChocolateDrip
          className="h-14 md:h-20"
          variant={normalizeDripStyle(settings.drip_style)}
          customUrl={settings.drip_custom_url}
        />
      )}
      <StarField />
      <div className="mx-auto flex min-h-[80svh] max-w-3xl flex-col items-center justify-center px-5 pb-16 pt-8 text-center md:min-h-[72vh]">
        <BrandMark className="mb-6 text-3xl md:text-4xl" />

        <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 font-display text-sm font-medium text-primary-foreground">
          <StarIcon className="size-3.5" /> {isHome ? settings.hero_badge : catalog.badge}
        </p>

        <h1 className="text-4xl font-semibold leading-[1.05] text-chocolate sm:text-5xl md:text-6xl">
          {isHome ? settings.hero_title : catalog.heading}
        </h1>

        <p className="mt-4 max-w-md text-lg text-foreground/80">{settings.slogan}</p>

        <ul className="mt-5 flex flex-wrap justify-center gap-2 text-sm font-semibold text-chocolate">
          <li className="rounded-full border border-border bg-card px-3 py-1">{settings.highlight_1}</li>
          <li className="rounded-full border border-border bg-card px-3 py-1">{settings.highlight_2}</li>
          <li className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1">
            <MapPin className="size-3.5 text-primary" /> {settings.location}
          </li>
        </ul>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <CatalogMenu current={catalog.slug} />
        </div>
      </div>
      <div className="stitch-border" />
    </header>
  );
}
