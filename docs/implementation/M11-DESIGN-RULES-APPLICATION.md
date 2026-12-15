# M11 — Motion and interaction rules from the handoff report

Status: applied in the design preview, pending owner acceptance. On 2026-12-04 the owner asked to read the handoff material on the branch `experiment/tools-current-design` and to benefit from it («افهم هذه وخلينا نستفيد منها»). That branch is read only: it carries a reduced `apps/web` and is not merged. Its six documents (`design-system`, `marketing-copy`, `animation-spec`, `components-and-motion`, `hosting-and-testing`, `arena-handoff-report`) were read; nothing was copied from its landing page, its components or its sales copy.

## Owner decisions (2026-12-04)

| Question | Decision |
|---|---|
| Positioning | The public site stays the company's own environmental-services site. The report's platform copy is not used. |
| Look | Navy and gold, the gradients, the 22 px radius and the 1240 px width stay. Only the report's motion and interaction rules are added. |
| Font | Cairo stays, hosted locally for the site, the panel and print. |
| Scope | Both the public site and the control panel. |
| Panel theme | Light and dark both stay. The first application removed the dark theme; the owner was asked and chose to keep it, so the toggle and the dark rules are back and the new rules apply to both themes. |

## Public site

- Hero title: one 200 ms reveal.
- Cards and step items: one 300 ms rise, staggered at 60, 120 and 180 ms. The former 450 ms entrance on every page child is gone.
- Cards: one hover lift of 2 px in 200 ms with the shadow and the border; the picture zoom on hover is gone.
- FAQ: the answer appears in 200 ms and the chevron turns in 200 ms.
- Buttons and links: colour changes in 150 ms; no lift and no scale.
- Request form: a required field says «* (مطلوب)»; an invalid field keeps what the visitor typed, gets one short Arabic reason under it, and shakes once for 300 ms. The reason goes away as soon as the field changes. The note under the submit button says the phone number is used only to answer the request.
- Phone layout: every control is at least 44 px tall.

## Control panel

- The page entrance and the dashboard stagger are gone; the report has no page entrance.
- Buttons change colour in 150 ms and no longer lift. Record cards lift 2 px in 200 ms; the picture zoom is gone.
- Popovers open in 150 ms, the command palette in 200 ms, the drawer in 280 ms. Toasts moved from the bottom corner to the top centre, so they cover neither the page title nor the page actions.
- Tables: the header is 48 px with its own background and a 600 weight, rows are at least 48 px, the hover is 150 ms, and numeric columns (reference, date, price, counts, time) sit at the left edge of the Arabic row in a left-to-right, isolated direction. Dates in those cells use `formatDateLtr`, which drops the locale's right-to-left marks so that day, month and year keep their written order.
- Status badges: an 8 px dot and the status text, 600 weight.
- Forms: `PanelForm` replaces `<form noValidate>` in the eight panel forms (catalog item, category, company settings, team member, request, quote, customer, website settings). On submit it checks every enabled field, marks the invalid ones with `aria-invalid`, shows one short Arabic reason under each, and shakes each once for 300 ms; nothing is saved and nothing typed is lost. The reason disappears when the field changes. Required fields carry «* مطلوب». The browser's own validation is switched off, because its messages follow the system language, not Arabic.
- Phone layout: every control is at least 44 px tall.

## Not applied

- The report's light-only rule: the owner kept both panel themes.
- «No webfonts» and the report's icon set: Cairo and the current icons stay.
- The platform sales copy, the pricing and the hosting plan (Vercel, Render, Neon, Cloudflare): hosting is still an open decision (ADR-0014).
- No component library was added.

## The report's twelve browser cases

The cases are written for the report's own platform and hosting. They were run here against the workspace preview, where there is no server and no login.

| Case | What it checks | Result in the workspace preview |
|---|---|---|
| T1 | Home: right-to-left, Arabic, title and navigation, no console errors | Pass |
| T2 | Server status | Not applicable: no server is connected. The preview bar says the data is stored in this browser only. |
| T3 | Catalog: cards with name, price and a details link | Pass |
| T4 | Item details with the request button | Pass |
| T5 | Request form: success message, Arabic errors on empty required fields | Pass |
| T6 | Quote form: clear errors next to each field | Pass |
| T7 | Admin login | Not applicable: the preview has no authentication. |
| T8 | Admin lists and status change | Pass |
| T9 | Phone: no horizontal scrolling, touch targets, menu, usable form | Pass at 390 px |
| T10 | Slow connection and web vitals | Not measured: the sandbox network is not representative. To be measured on the real host. |
| T11 | Accessibility tree: every control has a name, every field has a label | Pass for the automated part on nine pages; this is not a WCAG audit. |
| T12 | Back, forward and reload | Pass |

## Verification

`npx tsc --noEmit`, `npx eslint src tests`, and the three web test files pass (foundation 31, identity 6, contract 3). The headless Chromium flow for these rules passes 41 of 41 checks: required marks, Arabic field errors with the 300 ms shake and no save on error, the error clearing on input, the same rules in the dark theme, table header and row heights, badge dot, numeric alignment, the timing of every move (300 ms at 0/60/120/180 ms, 200 ms, 150 ms), no motion under `prefers-reduced-motion`, 44 px targets and no horizontal overflow at 390 px, the names and labels of every control on nine pages, and back, forward and reload. The earlier flows still pass (management 21, sales and operations 22, site request 9).

## Limits

- Contrast was not measured in either theme.
- The reduced-motion setting «حركة مخفضة» in the panel and the system preference both stop every animation and transition.
- T2, T7 and T10 need the server, the login and a real host.

## Next

The owner's acceptance of the look and the motion in the preview. Nothing here changes the server contract or the hosting decision.

Since this milestone the preview opens with labelled demo content in every part, so the look can be judged with data in it; see [M12](M12-DEMO-CONTENT.md).
