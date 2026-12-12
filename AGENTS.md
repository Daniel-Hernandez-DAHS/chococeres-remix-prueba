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
- Orders go to WhatsApp (wa.me) and are also saved as 'pending' in the `orders` table via the public `submitWebOrder` server fn (validated, service-role insert); admins manage status in /chocoadmin Pedidos. Why: the business takes orders by WhatsApp but tracks them in a calendar.
- WhatsApp number and hero highlights live in the single-row `site_settings` table (`src/lib/settings.ts`), with `src/data/brand.ts` as fallback. Why: editable from the admin Configuración tab.
- Products live in the Lovable Cloud `products` table, edited at the private `/chocoadmin` page; `src/data/products.ts` is only a fallback shown while loading. Brand info is in `src/data/brand.ts`. Why: the owner edits products without code.
- Admin access: public sign-up is off; exactly one `super_admin` (unique index on `user_roles`) creates/deletes `admin` accounts via `src/lib/admin.functions.ts` (service-role, after a role check). Login accepts username (`profiles.username`) or email; username→email is resolved server-side so emails are never exposed. Why: owner wanted one super admin account that manages the rest.
- Order rules (totals, message format, min delivery date, phone validation) live in `src/lib/order.ts` with zod and are covered by `src/lib/order.test.ts`. Why: one tested source of truth for the order.
- `/` is the general catalog; every other catalog (Navidad, cumpleaños, madres, admin-created panels) is served by `src/routes/$slug.tsx` via the shared `CatalogPage`. Why: one dynamic route instead of duplicated static files.
- Store orders send only product/topping ids; `submitWebOrder` reprices them from the DB with `priceWebItems` (`src/lib/orders.ts`, tested). Why: totals can't be manipulated from the browser.
- Password reset redirects go through `safeOrigin` in `src/lib/admin-rules.ts`. Why: reset links only point to the official site or this project's previews.
- Installable apps are manifest-only, no service worker: store `public/manifest.webmanifest` (linked from `catalogHead`) and admin `public/manifest-admin.webmanifest` (linked from /chocoadmin, scope /chocoadmin). Why: two separately installable apps without stale-cache risk.
- Favicon and app icons come from `/api/public/app-icon/$kind` (store|admin), which serves the uploaded logo or its `-admin.png` twin (logo + "A" badge, made by `LogoCropDialog`) and falls back to static icons in public/. Why: icons follow the logo edited in Configuración.
- Password recovery errors are classified in `src/lib/password-errors.ts`; show character requirements from Auth's rejection without changing the hosted policy. Why: password validation failures must not be mistaken for expired recovery links.
- Admin order creation and editing share the form in OrdersPanel; edits use the validated payload in order-edit.ts and the existing staff-scoped client, preserving source and creation metadata. Why: web and manual orders remain editable without resetting their history or status.
- Reports (`src/lib/reports.ts`, tested) group orders by order date (`created_at`), not delivery date; sales count confirmed+delivered unless "Incluir pendientes"; Excel export uses `xlsx` loaded on click. Why: one tested source for report numbers.
