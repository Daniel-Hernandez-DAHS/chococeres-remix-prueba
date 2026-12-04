import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { Hero } from "@/components/catalog/Hero";
import { MobileCartBar } from "@/components/catalog/MobileCartBar";
import { OrderForm } from "@/components/catalog/OrderForm";
import { OrderSummary } from "@/components/catalog/OrderSummary";
import { ProductCard } from "@/components/catalog/ProductCard";
import { SiteFooter } from "@/components/catalog/SiteFooter";
import { StarIcon } from "@/components/catalog/Stars";
import { InstallPrompt, InstallProvider } from "@/components/catalog/InstallPrompt";
import { useSiteSettings } from "@/lib/settings";
import { type Catalog, catalogs, getCatalog } from "@/data/catalogs";
import { useStoreCatalog } from "@/lib/catalogs-db";
import { toppingsFor, useToppings } from "@/lib/toppings";
import { catalogProductsQuery, fallbackFor } from "@/lib/products-db";
import { addToCart, removeFromCart, setLineQty, useCart } from "@/hooks/use-cart";
import { cartCount, cartTotal } from "@/lib/order";

export function catalogHead(slug: string) {
  const known = catalogs.find((c) => c.slug === slug);
  const catalog = known ?? { ...getCatalog("general"), seoTitle: "Catálogo Chococeres", seoDescription: "Detalles con sabor a chocolate. Haz tu pedido por WhatsApp. El Santuario - Antioquia." };
  return {
    meta: [
      { title: catalog.seoTitle },
      { name: "description", content: catalog.seoDescription },
      { property: "og:title", content: catalog.seoTitle },
      { property: "og:description", content: catalog.seoDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: catalog.seoTitle },
      { name: "twitter:description", content: catalog.seoDescription },
    ],
    links: [
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/api/public/app-icon/store" },
    ],
  };
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mb-8 text-center">
      <p className="inline-flex items-center gap-2 font-display text-sm font-medium uppercase tracking-[0.18em] text-primary">
        <StarIcon className="size-3" /> {eyebrow} <StarIcon className="size-3" />
      </p>
      <h2 className="mt-2 text-3xl font-semibold text-chocolate md:text-4xl">{title}</h2>
      {text && <p className="mx-auto mt-2 max-w-md text-muted-foreground">{text}</p>}
    </div>
  );
}

export function CatalogPage({ slug }: { slug: string }) {
  const { catalog: live, loading } = useStoreCatalog(slug);
  if (!live) {
    return (
      <div className="grid min-h-screen place-items-center px-5 text-center">
        <p className="text-muted-foreground">{loading ? "Cargando catálogo…" : "Este catálogo no está disponible."}</p>
      </div>
    );
  }
  return <CatalogView catalog={live} />;
}

function CatalogView({ catalog }: { catalog: Catalog }) {
  const allToppings = useToppings();
  const fallback = useMemo(() => fallbackFor(catalog.slug), [catalog]);
  const { data } = useQuery({ ...catalogProductsQuery(catalog.slug), placeholderData: fallback });
  const products = data ?? fallback;
  const { lines, qtyOf } = useCart(products);
  const total = cartTotal(lines);
  const count = cartCount(lines);
  const { background_url } = useSiteSettings();

  return (
    <InstallProvider>
    <div
      className={`${count > 0 ? "pb-24 lg:pb-0" : ""} ${background_url ? "bg-cover bg-center bg-fixed" : ""}`}
      style={background_url ? { backgroundImage: `url(${background_url})` } : undefined}
    >
      <Hero catalog={catalog} />

      <main>
        <section id="catalogo" className="mx-auto max-w-6xl scroll-mt-4 px-5 py-14 md:py-20">
          <SectionTitle
            eyebrow="Catálogo"
            title={catalog.sectionTitle}
            text="Elige tus favoritos y la cantidad. Al final llenas tus datos y nos llega el pedido por WhatsApp."
          />
          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="grid gap-5 sm:grid-cols-2">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  quantity={qtyOf(p.id)}
                  toppings={toppingsFor(allToppings, p.toppingIds)}
                  onChange={(q) => setLineQty(p, undefined, q)}
                  onAddWithTopping={(t, phrase) => addToCart(p, t, phrase)}
                />
              ))}
            </div>
            <aside className="hidden lg:block">
              <div className="sticky top-6">
                <OrderSummary lines={lines} total={total} onRemove={removeFromCart} />
              </div>
            </aside>
          </div>
        </section>

        <section id="pedido" className="scroll-mt-4 bg-secondary/60 py-14 md:py-20">
          <div className="mx-auto max-w-6xl px-5">
            <SectionTitle eyebrow="Tu pedido" title="¿A dónde lo llevamos?" />
            <div className="mx-auto grid max-w-4xl items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
              <OrderSummary lines={lines} total={total} onRemove={removeFromCart} />
              <OrderForm lines={lines} orderTitle={catalog.orderTitle} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileCartBar lines={lines} total={total} count={count} />
      <InstallPrompt raised={count > 0} />
    </div>
    </InstallProvider>
  );
}
