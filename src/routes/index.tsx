import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";

export const Route = createFileRoute("/")({
  head: () => catalogHead("general"),
  component: () => <CatalogPage slug="general" />,
});
