import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";

export const Route = createFileRoute("/madres")({
  head: () => catalogHead("madres"),
  component: () => <CatalogPage slug="madres" />,
});
