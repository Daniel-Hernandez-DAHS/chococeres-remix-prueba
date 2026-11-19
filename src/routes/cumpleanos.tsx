import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";
import { getCatalog } from "@/data/catalogs";

const catalog = getCatalog("cumpleanos");

export const Route = createFileRoute("/cumpleanos")({
  head: () => catalogHead(catalog),
  component: () => <CatalogPage catalog={catalog} />,
});
