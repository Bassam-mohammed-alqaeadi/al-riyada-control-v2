# M01 foundation acceptance — integrated batch
Status: in progress; no closure or production readiness claim.
## Scope and evidence
- Commercial chrome, profile preview, preferences, route search: implementation present; browser verification pending.
- Dynamic form: four field kinds, definition validation and two examples.
- Dynamic view: registered columns, table/cards, search, sorting, pagination, detail preview; synthetic records only.
- Actions: local preview action only. No configurable executable actions or server authorization.
- Locale: Arabic active; English remains disabled pending translation and bidirectional visual checks. Do not represent a translated shell as a translated platform.
- CI now invokes foundation tests before lint/typecheck/build.
## Acceptance checklist
1. npm ci with synchronized committed lockfile; do not bypass the lock mismatch.
2. npm run test:foundation, lint, typecheck, build; all must pass.
3. Development browser 360/768/1366px: sidebar, topbar, search, keyboard, menus, profile, preferences, dialog focus, theme/system and reduced motion.
4. Reload and cross-tab preferences; corrupted storage, disabled history, clear, reset; check no raw queries or sensitive values are persisted.
5. Layout lab dynamic form: required, boundaries, false and zero, unknown definition, switch schemas, reset. Dynamic view: columns, search, sort, pagination, empty and preview.
6. API artisan tests, /up, /health, /ready and disconnect/reconnect smoke. Verify actual CI run.
7. English translation and RTL/LTR acceptance must remain explicitly outstanding until complete; owner decides whether it is deferred to M06.
8. Review against GOV-04 feature completeness; owner accepts scope and evidence. No automatic close.
## Blockers
Connector does not provide installed Next.js docs or runtime; local Windows dependency installation and actual browser/build evidence needed. Earlier design import changed package.json dependencies; package-lock synchronization must be verified locally. No database migrations or auth in this tranche.

## Windows owner evidence — 4283f00 and lockfile correction
Owner console: npm install audited 542 packages, reported zero vulnerabilities; foundation 7/7; TypeScript passed; production build completed. ESLint failed (9 errors, 1 warning): workspace search synchronous effect state, select-menu render-time refs and unsupported button aria-invalid. Corrective change uses focus event and derived responsive visibility, resolves portal host in click handler and uses data-invalid/aria-describedby for button. No lint suppression. Re-run all checks on corrective commit; no claim of success yet. Dev 500 errors previously referenced missing generated .next/dev files; stop development server before deleting .next or building, then restart. Owner committed synchronized lockfile at 3ed500b; root dependency declarations now match package.json. Clean npm ci and CI evidence remain required.
