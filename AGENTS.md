<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Single-page catalog with no database: orders are sent only as a pre-filled WhatsApp message (wa.me link). Why: the business takes orders by WhatsApp.
- Products live in the Lovable Cloud `products` table (edited by the owner at the private `/chocoadmin` page; the first account created becomes admin via `user_roles`); `src/data/products.ts` is only a fallback shown while loading. Brand info (logo, WhatsApp, Instagram) is in `src/data/brand.ts`. Old rule: Products lived in `src/data/products.ts` and brand info (logo, WhatsApp, Instagram) in `src/data/brand.ts`; images are optional (`null` shows a styled placeholder). Why: the owner edits data and adds photos later without touching components.
- Order rules (totals, message format, min delivery date, phone validation) live in `src/lib/order.ts` with zod and are covered by `src/lib/order.test.ts`. Why: one tested source of truth for the order.
- Each catalog (general, Navidad, cumpleaños, madres) is its own route rendering the shared `CatalogPage`; catalog text and product lists live in `src/data/catalogs.ts`. Why: separate shareable links per occasion without duplicating page code.
