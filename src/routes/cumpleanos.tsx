import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";

export const Route = createFileRoute("/cumpleanos")({
  head: () => catalogHead("cumpleanos"),
  component: () => <CatalogPage slug="cumpleanos" />,
});
