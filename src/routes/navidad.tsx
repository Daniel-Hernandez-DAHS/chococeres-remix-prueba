import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";

export const Route = createFileRoute("/navidad")({
  head: () => catalogHead("navidad"),
  component: () => <CatalogPage slug="navidad" />,
});
