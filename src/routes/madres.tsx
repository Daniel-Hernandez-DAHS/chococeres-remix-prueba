import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";
import { getCatalog } from "@/data/catalogs";

const catalog = getCatalog("madres");

export const Route = createFileRoute("/madres")({
  head: () => catalogHead(catalog),
  component: () => <CatalogPage catalog={catalog} />,
});
