import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";
import { getCatalog } from "@/data/catalogs";

const catalog = getCatalog("navidad");

export const Route = createFileRoute("/navidad")({
  head: () => catalogHead(catalog),
  component: () => <CatalogPage catalog={catalog} />,
});
