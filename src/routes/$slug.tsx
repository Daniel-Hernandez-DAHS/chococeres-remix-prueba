import { createFileRoute } from "@tanstack/react-router";

import { CatalogPage, catalogHead } from "@/components/catalog/CatalogPage";

// Every catalog except the main one (/) lives here: /navidad, /cumpleanos, /madres and panels made in /chocoadmin.
export const Route = createFileRoute("/$slug")({
  head: ({ params }) => catalogHead(params.slug),
  component: SlugCatalog,
});

function SlugCatalog() {
  const { slug } = Route.useParams();
  return <CatalogPage slug={slug} />;
}
