import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { Hero } from "@/components/catalog/Hero";
import { MobileCartBar } from "@/components/catalog/MobileCartBar";
import { OrderForm } from "@/components/catalog/OrderForm";
import { OrderSummary } from "@/components/catalog/OrderSummary";
import { ProductCard } from "@/components/catalog/ProductCard";
import { SiteFooter } from "@/components/catalog/SiteFooter";
import { StarIcon } from "@/components/catalog/Stars";
import type { Catalog } from "@/data/catalogs";
import { catalogProductsQuery, fallbackFor } from "@/lib/products-db";
import { type Cart, cartCount, cartLines, cartTotal, MAX_QTY_PER_PRODUCT } from "@/lib/order";

export function catalogHead(catalog: Catalog) {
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

export function CatalogPage({ catalog }: { catalog: Catalog }) {
  const fallback = useMemo(() => fallbackFor(catalog.slug), [catalog]);
  const { data } = useQuery({ ...catalogProductsQuery(catalog.slug), placeholderData: fallback });
  const products = data ?? fallback;
  const [cart, setCart] = useState<Cart>({});

  const lines = useMemo(() => cartLines(cart, products), [cart, products]);
  const total = cartTotal(lines);
  const count = cartCount(lines);

  const setQty = (id: string, qty: number) =>
    setCart((c) => ({ ...c, [id]: Math.max(0, Math.min(MAX_QTY_PER_PRODUCT, qty)) }));

  return (
    <div className={count > 0 ? "pb-24 lg:pb-0" : undefined}>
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
                <ProductCard key={p.id} product={p} quantity={cart[p.id] ?? 0} onChange={(q) => setQty(p.id, q)} />
              ))}
            </div>
            <aside className="hidden lg:block">
              <div className="sticky top-6">
                <OrderSummary lines={lines} total={total} onRemove={(id) => setQty(id, 0)} />
              </div>
            </aside>
          </div>
        </section>

        <section id="pedido" className="scroll-mt-4 bg-secondary/60 py-14 md:py-20">
          <div className="mx-auto max-w-6xl px-5">
            <SectionTitle eyebrow="Tu pedido" title="¿A dónde lo llevamos?" />
            <div className="mx-auto grid max-w-4xl items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
              <OrderSummary lines={lines} total={total} onRemove={(id) => setQty(id, 0)} />
              <OrderForm lines={lines} orderTitle={catalog.orderTitle} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileCartBar lines={lines} total={total} count={count} />
    </div>
  );
}
