# Web application
Next.js / React / TypeScript, npm. The owner's supplied previous design system is the canonical UI implementation: src/app/globals.css and layout/workspace-sidebar.css and workspace-header.css. Original UI and shared components retained; only brand colors and integration-specific layout wiring adapted. Cairo typography and source sizes and motion retained. See docs/implementation/M01-DESIGN-IMPORT.md.

Local: after this import run npm install once to resolve new design dependencies and regenerate package-lock.json, then npm run lint, npm run typecheck, npm run build, npm run dev. Commit the reviewed lockfile to this same branch; subsequent installs use npm ci. The previous lockfile is intentionally retained until real resolution; CI will not pass npm ci before regeneration. / is a real diagnostics page; /design-system is a development-only component showcase, not business data. No auth/roles from the source project.

## Admin scaffold
Open http://localhost:3000/admin in development. Compact is default, the desktop header offers comfortable density and theme toggles, and mobile uses a 44px touch target. Search and sidebar navigate to actual scaffold routes; every unfinished section is explicitly marked not connected. Admin preview is not an authenticated production workspace. Root diagnostics and /design-system remain available. Run npm install once if the design dependency lock has not yet been regenerated, then lint, typecheck and build.

## Layout lab
Open /layout-lab in development to preview eight reusable layouts and local-only interactions. Admin pages now compose the same layout primitives. No API writes; no new dependencies. Check mobile, keyboard, light/dark, compact/comfortable and local build before accepting M01.

## Catalog vertical pilot
Open /admin/products and /admin/services in development. Default is explicitly temporary interactive preview; enabled local identity pilot reads and writes the isolated PostgreSQL catalog through the existing allowlisted same-origin transport. See ../../docs/implementation/M03-M08-CATALOG-PILOT.md. No public publishing or checkout.
