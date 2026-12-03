# Web application
Next.js 16 / React 19 / TypeScript, npm. Three surfaces live here:

- **Control panel** (`/admin`, `/admin/[section]`) — this project's own design system in `src/features/panel` (prefix `.rp`, ADR-0016).
- **Public website** (`/`, `/about`, `/products`, `/products/[category]`, `/services`, `/services/[category]`, `/bundles`, `/bundles/[category]`, `/item/[id]`, `/faq`, `/contact`, `/request`) — its own stylesheet in `src/features/site/site.css` (prefix `.st` inside `.site`, ADR-0020), shown in development and in the design preview only.
- **Imported workspace** (`src/app/globals.css`, `layout/workspace-sidebar.css`, `layout/workspace-header.css`) — only for `/readiness`, `/preferences`, `/design-system`, `/layout-lab` and `/identity`; it must not be extended.

Cairo is self-hosted from `public/fonts`. See ../../docs/foundation/DOC-010-DESIGN-SYSTEM.md and ../../docs/implementation/M01-DESIGN-IMPORT.md.

## Run locally
`npm ci`, then `npm run dev` (http://localhost:3000). In development `/` is the public website and `/readiness` is the diagnostics page; a normal production build keeps the diagnostics page at `/` because the smoke checks read it. Checks: `npm run lint`, `npm run typecheck`, `npm run test:foundation`, `npm run test:identity`, `npm run test:contract`, `npm run build`.

## Design review from a production build
`PANEL_DESIGN_PREVIEW=true npm run build`, then `PANEL_DESIGN_PREVIEW=true npm run start` renders the public website and the control panel with preview-only data and no backend (ADR-0017, ADR-0020); use the same value for both. Without the variable a production build answers 404 for `/admin` and for every website page, and `/` stays the diagnostics page; never set it in a deployment. A development server needs a working HMR WebSocket for the page to become interactive; a proxy that blocks WebSocket upgrades leaves the dev page server-rendered only. `DEV_ALLOWED_ORIGINS` (comma-separated hostnames) lets the dev server accept HMR requests from other origins.

## Public website
Built from the benchmark in ../../docs/discovery/DISC-002-PUBLIC-WEBSITE-BENCHMARK-2026-12-03.md. It reads the same preview settings and catalog as the panel: only items with status «منشور» are listed, a category without published items is hidden, and the first image in the owner's order is the cover. Phone and WhatsApp actions appear only when the company settings have those numbers; prices appear only when «إظهار الأسعار» is on, and anything without a fixed price reads «حسب الطلب». Safety, guarantee, company figures and customer reviews are empty by default and their sections are not rendered until the owner writes them. `/request` is a three-step form that stores the request in the preview business store (source «الموقع الإلكتروني», status «طلب جديد») so it appears in the panel's sales section; in the preview it lives in this tab only. The search-engine title and description are saved in settings but need the server connection before they take effect. Not published: no domain, no indexing (`noindex`), no backend.

## Control panel
Sections by business function, as the owner chose (ADR-0018): `/admin` home, `/admin/sales` (requests and quotes), `/admin/customers`, `/admin/catalog` (products, services, bundles), `/admin/website` (pages, home, about and trust, FAQ, contact and search text), `/admin/team` (per-section permissions) and `/admin/settings` (categories, company, coverage, panel sections, statuses, display). Adding an item starts with a category, shows the properties defined for it, then name, price and images; no keys or types are shown. The legacy routes `/admin/products`, `/admin/services`, `/admin/requests` and `/admin/customization` answer 307 to the new sections. Without `IDENTITY_PILOT` the panel is an explicitly temporary preview: catalog, sales and customer records stay in memory, settings and team in this browser, «تحميل بيانات تجريبية» loads labelled demo records and «مسح بيانات المعاينة» removes them. Theme, density and reduced motion are local preferences; the topbar search opens quick navigation (Ctrl/Cmd+K). It is not an authenticated production workspace.

## Layout lab
`/layout-lab` in development previews the eight reusable layouts of the imported system with local-only interactions. The imported admin pages that used these layouts were removed by the redesign. No API writes; no new dependencies.

## Catalog vertical pilot
Open `/admin/catalog`. Default is the interactive preview described above. The local identity pilot (`IDENTITY_PILOT=true`, development only) reads and writes the isolated PostgreSQL catalog through the existing allowlisted same-origin transport, but it has not been tested since the restructure and the backend contract (types with a stable key and version) no longer matches the owner's model; it must stay off until the contract is revised (ADR-0019) and the owner approves the panel. See ../../docs/implementation/M03-M08-CATALOG-PILOT.md. No public publishing or checkout.
