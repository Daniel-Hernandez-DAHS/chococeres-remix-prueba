import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage } from "@/components/catalog/CatalogPage";

// Paneles creados desde /chocoadmin (los fijos tienen su propia página).
export const Route = createFileRoute("/$slug")({
  head: () => ({
    meta: [
      { title: "Catálogo Chococeres" },
      { name: "description", content: "Detalles con sabor a chocolate. Haz tu pedido por WhatsApp. El Santuario - Antioquia." },
      { property: "og:title", content: "Catálogo Chococeres" },
      { property: "og:description", content: "Detalles con sabor a chocolate. Haz tu pedido por WhatsApp." },
    ],
  }),
  component: SlugCatalog,
});

function SlugCatalog() {
  const { slug } = Route.useParams();
  return <CatalogPage slug={slug} />;
}
