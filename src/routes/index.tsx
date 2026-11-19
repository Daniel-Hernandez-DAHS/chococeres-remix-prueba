import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";
import { getCatalog } from "@/data/catalogs";

const catalog = getCatalog("general");

export const Route = createFileRoute("/")({
  head: () => catalogHead(catalog),
  component: () => <CatalogPage catalog={catalog} />,
});
