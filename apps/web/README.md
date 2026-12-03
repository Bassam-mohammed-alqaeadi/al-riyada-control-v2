# Web application
Next.js 16 / React 19 / TypeScript, npm. The control panel (`/admin`, `/admin/[section]`) uses this project's own design system in `src/features/panel` (prefix `.rp`, ADR-0016). The owner's imported design system (`src/app/globals.css`, `layout/workspace-sidebar.css`, `layout/workspace-header.css`) remains only for `/readiness`, `/preferences`, `/design-system`, `/layout-lab` and `/identity` until the website milestone and must not be extended. Cairo is self-hosted from `public/fonts`. See ../../docs/foundation/DOC-010-DESIGN-SYSTEM.md and ../../docs/implementation/M01-DESIGN-IMPORT.md.

## Run locally
`npm ci`, then `npm run dev` (http://localhost:3000). In development `/` redirects to the control panel and `/readiness` is the diagnostics page; a normal production build keeps the diagnostics page at `/` because the smoke checks read it. Checks: `npm run lint`, `npm run typecheck`, `npm run test:foundation`, `npm run test:identity`, `npm run test:contract`, `npm run build`.

## Design review from a production build
`PANEL_DESIGN_PREVIEW=true npm run build`, then `PANEL_DESIGN_PREVIEW=true npm run start` renders the control panel with preview-only data and no backend (ADR-0017); use the same value for both so the root redirect points at the panel. Without the variable a production build answers 404 for `/admin`; never set it in a deployment. A development server needs a working HMR WebSocket for the page to become interactive; a proxy that blocks WebSocket upgrades leaves the dev page server-rendered only. `DEV_ALLOWED_ORIGINS` (comma-separated hostnames) lets the dev server accept HMR requests from other origins.

## Control panel
`/admin` overview, `/admin/products`, `/admin/services`, `/admin/settings`; the other sections show their DOC-003 scope with a «قيد التطوير» badge. Without `IDENTITY_PILOT` the panel is an explicitly temporary preview: records stay in memory, «تحميل بيانات تجريبية» loads labelled demo records and «مسح بيانات المعاينة» removes them. Theme, density and reduced motion are local preferences; the topbar search opens quick navigation (Ctrl/Cmd+K). It is not an authenticated production workspace.

## Layout lab
`/layout-lab` in development previews the eight reusable layouts of the imported system with local-only interactions. The imported admin pages that used these layouts were removed by the redesign. No API writes; no new dependencies.

## Catalog vertical pilot
Open `/admin/products` and `/admin/services`. Default is the interactive preview described above; the enabled local identity pilot (`IDENTITY_PILOT=true`, development only) reads and writes the isolated PostgreSQL catalog through the existing allowlisted same-origin transport. See ../../docs/implementation/M03-M08-CATALOG-PILOT.md. No public publishing or checkout.
