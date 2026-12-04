# Handoff Report — Al-Riyada Control: Design, Landing Page & Motion

**Purpose:** this report is for the AI agent building the Al-Riyada Control platform (via arena.ai). It points at the exact files in this repository that define the approved design and motion, so the platform can be built from them instead of invented from scratch.

- **Repository:** `Bassam-mohammed-alqaeadi/al-riyada-control-v2`
- **Branch:** `experiment/tools-current-design`
- **Branch URL:** https://github.com/Bassam-mohammed-alqaeadi/al-riyada-control-v2/tree/experiment/tools-current-design
- **Date:** 2026-12-04
- **Status:** experiment branch — design trial, not the production site. The production platform is still under development (milestones M00 closed, M01 in progress, website itself is M09).

## Commits on this branch

| Commit | What it holds |
|---|---|
| `5b2fa43` | Current web design imported from v1 (`apps/web`) — the engineering check page + tokens |
| `46ba543` | Trial results of 10 GitHub tools as docs (`docs/experiment/`) |
| `ab8dab1` | Landing page route (`apps/web/src/app/landing/`) |
| `da7de2b` | Motion added to the landing page (CSS) + motion doc updated |
| *(this push)* | Animation spec + static preview + this report |
| *(this push)* | Animated insects (butterfly, bee, ant) + spec/report updates |

## Files to read (in this order)

| Path | What it is |
|---|---|
| `docs/experiment/design-system.md` | **Read first.** Design system: tokens, typography, components, breakpoints, anti-patterns, 7 open owner decisions |
| `docs/experiment/marketing-copy.md` | Approved Arabic sales copy (hero, problem, 4 value props, catalog, how-it-works, quote form, 5 FAQs). 10 `[يحتاج تأكيد]` placeholders — never invent the missing facts |
| `apps/web/src/app/landing/page.tsx` | Landing page (React server component, Next.js App Router) — copy + structure, word for word from the copy doc |
| `apps/web/src/app/landing/landing.css` | Landing styles + **all motion**. Every value is a design token; scoped under `.landing` |
| `apps/web/src/app/landing/layout.tsx` | Route layout — imports `landing.css` (App Router allows global CSS only in layouts) |
| `docs/experiment/animation-spec.md` | Motion specification in Arabic: 9 motions, each with where it appears, trigger, duration, easing — plus the ready-to-copy CSS |
| `docs/experiment/components-and-motion.md` | UI-element + motion map (Uiverse / Transitions trial), incl. §6: what is implemented vs. not yet |
| `docs/experiment/hosting-and-testing.md` | Hosting picks (Vercel + Render + Neon + Cloudflare) and the 12 Agent Browser test cases T1–T12 |
| `docs/experiment/preview/landing-preview.html` | **Static render of the landing page for viewing without running Next.js.** Same copy, CSS and structure; open it in a browser to see the design and motion. The Next.js source is the truth, not this file |
| `apps/web/src/app/page.tsx` | The live engineering check page — untouched by this experiment, do not modify it here |

## Design tokens (core values)

- Background `#f6f7fa`, surface `#ffffff`, surface-muted `#eef1f6`
- Text `#17203e`, muted `#4b5568`, placeholder `#5b6678`
- Primary (gold-brown) `#7a541a`, primary-hover `#5f3f12`, on-primary `#ffffff`
- Border `#dce1eb`, border-strong `#c3cad8`
- Success `#16734c`, warning `#a34c22`, danger `#b3261e`, info `#175cd3`, focus ring `#7a541a`
- Radius: 8 / 10 / 14 px; public page max-width 1120 px; check page max-width 720 px
- Fonts: system fonts only (`system-ui, "Segoe UI", Tahoma, Arial, sans-serif`) — no webfonts (low-bandwidth rule)
- Language: Arabic-first, RTL (`lang="ar" dir="rtl"`); no custom font, no logo yet (brand is text «الريادة كنترول»)

## Landing page structure (8 sections)

Header (text brand + nav + CTA) → Hero → Problem → Why Al-Riyada (4 value cards) → Catalog (3 cards: services / products incl. Zarafan / quotes) → How it works (3 numbered steps) → Quote form (name, phone, request-type radios, details, submit «أرسل طلبي») → FAQ (5 items, native `<details>`) → Final CTA → Footer (about, links, contact placeholders, © 2026).

Decorative animated insects: a butterfly and a bee drift across the hero, an ant walks the footer edge — pure CSS + inline SVG in `page.tsx` / `landing.css`, hidden under `prefers-reduced-motion`. See `animation-spec.md` §10.

## Motion — what is implemented

| Motion | Where | Trigger | Duration |
|---|---|---|---|
| Hero title reveal | Hero title | Page load | 200 ms |
| Staggered card entrance | Feature/catalog/step cards | Page load | 300 ms, delays 60/120/180 ms |
| Card hover lift (−2 px + shadow) | Every card | Hover | 200 ms |
| FAQ panel reveal | FAQ answers | Opening an item | 200 ms |
| Field error shake | Quote form fields | Invalid field after user interaction (`:user-invalid`) | 300 ms |
| Button & link transitions | Buttons, nav/footer links | Hover/focus | 150 ms |
| Animated insects (butterfly, bee, ant) | Hero + footer | Continuous loops | 16–48 s paths, 140–320 ms wing motion |

Rules: transform/opacity only, 150–300 ms, all stopped under `prefers-reduced-motion`. Verified in headless Chrome 158: 8 sections, 1 h1, all form fields, 5 FAQ items, toggle works, zero console errors, zero external references; hover lift verified by computed style (`matrix(1, 0, 0, 1, 0, -2)` + shadow).

## Motion — proposed, NOT yet implemented

- **Success check** (400 ms checkmark draw after submit) — needs the quote form wired to a backend first.
- **Skeleton loading** (1.5 s shimmer) — for server-fetched content.
- **Dropdown reveal** (150 ms fade + slide) — for future dropdown menus.

## How to use this material (instructions for the building agent)

1. Read `design-system.md` first and follow it exactly: use the tokens, the component rules and the breakpoints; do not introduce new colors, fonts or radii.
2. Use the copy from `marketing-copy.md` word for word. Every `[يحتاج تأكيد]` placeholder stays visible — never invent a price, a service list, a reply time, contact details or social proof.
3. Build from `apps/web/src/app/landing/page.tsx` + `landing.css` as the reference implementation. Keep the `.landing` scope so styles never leak into the check page.
4. Apply the motion from `animation-spec.md` / `landing.css` as specified. Do not add motion outside that list without measuring it first on a weak phone (150–300 ms, transform/opacity only).
5. Do not touch `apps/web/src/app/page.tsx` (the engineering check page) or anything outside `apps/web/src/app/landing/` and `docs/experiment/` on this branch.
6. The quote form has **no backend yet** (`method="post"`, no action). Do not pretend submissions work.

## Honest limits

- The real Design Extract / Impeccable / Agent Browser tool runs need a live preview URL; the site is not deployed yet. The trial so far applied those tools' methods by hand from code.
- Stitch was applied by hand (no MCP server/API key in this environment).
- The 9 `[يحتاج تأكيد]` placeholders in the landing page and the 10 in the copy doc are unresolved owner decisions — the page must not be published with invented values in their place.
