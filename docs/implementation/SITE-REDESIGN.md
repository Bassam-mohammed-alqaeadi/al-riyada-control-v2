# The public site to the same standard (after the panel redesign)

Status: applied in the design preview, pending owner acceptance. The owner rejected the first M15 panel on 2026-12-05 and gave the order for the rest of the work: the panel, then the public site, then the backend, each at professional quality. The panel's redesign is described in [M15-PANEL-REDESIGN](M15-PANEL-REDESIGN.md); this document records what changed in the public site to meet the same three requirements. The decisions are proposed in [ADR-0028](../governance/DOC-018-ADR.md).

## What the owner asked for, applied to the site

| Point | What it means here |
|---|---|
| Flexibility | The owner decides which sections the home page shows and in what order; the visitor decides how to see the catalog (search, order, cards or list); every page works on a phone |
| Professionalism | No control under 44 px on a phone, text that passes the contrast minimum, one menu and one accordion that behave as the visitor expects, no page that scrolls sideways |
| Professional animation | One motion scale, short and calm: a page fades in, the first screen arrives line by line, sections rise once as they come into view, one marker follows the visitor; everything stops for anyone who asked for less motion |
| Order | Panel, then public site, then backend (M16). M16 does not start before the panel and the site are accepted |

## What changed

### The owner arranges the home page

- The nine sections under the hero (services, service guide, why us, products, bundles, safety and guarantee, reviews, coverage, questions) have an order and a switch. The owner arranges them in «الموقع الإلكتروني» → «الصفحة الرئيسية» → «أقسام الصفحة الرئيسية»: drag a section by its handle (mouse, touch, or keyboard: space, then the arrow keys), move it with the arrow buttons, or switch it off. «الترتيب الافتراضي» brings the default back. The arrangement is saved with the rest of the website settings.
- The hero and the closing band «جاهزون لخدمتك» are always there. A section with nothing to show (no reasons, no reviews, no coverage areas) does not appear, whatever the arrangement says.
- The arrangement is stored in the website settings (`website.homeSections`), not in the browser preferences: it is content of the site, and it will move to the server with everything else in M16. Settings saved before this read as the default; an identifier the site does not know is dropped, and a section added later takes its place at the end.

### The visitor arranges the catalog pages

- Products and services have one toolbar: search, order (default, price lowest first, price highest first, name) and view (categories, cards, list). Bundles have search and order.
- The categories view is the default and nothing else. Searching or choosing an order moves to all items, as cards or as a list; asking for the categories again clears the search and the order. A count line says how many items are shown.
- An item without a fixed price keeps its place at the end of a price order.
- The order and the view are for the current visit; nothing is stored for a visitor.

### Motion

| What moves | How |
|---|---|
| A new page | One fade of 300 ms |
| The first screen | The eyebrow, title, text, promise, buttons, contact, points and links rise one after the other, 60 ms apart, 450 ms each |
| Sections below the first screen | Hidden until they come into view, then they rise once (450 ms); their cards follow 70 ms apart |
| The page the visitor is on | One marker slides behind the link of the current page (300 ms) |
| The header | Tightens once the page moves: stronger shadow, smaller mark |
| The phone menu | Opens with a fade and a small scale over a dimmed page (200–300 ms) |
| A question's answer | Grows with its content (300 ms) and the arrow turns |
| A card's picture | Enlarges 4% while the pointer is over the card (450 ms) |
| A button | Shrinks 2% while pressed (120 ms) |

- The scale is 120, 200, 300 and 450 ms. Everything is a change of transform or opacity, with one exception: the height of an open answer, which grows with its content.
- Sections arrive from the server visible. The reveal script hides only the sections that are still below the first screen, so nothing waits for JavaScript to be read, and a section that is already on screen never flashes.
- With the device's reduced-motion setting, nothing moves: no reveal, no animation, no transition.

### Fixes found in the audit

- **Controls under 44 px on a phone.** The «كل الخدمات» links (26 px), the heading links of the category cards (36 px), the rows inside a category card (32 px), the title links of the item cards (32 px), the «الشروط» summary (26 px), the map link (24 px), the category chip of an item page (27 px), the breadcrumb links (41 px wide), the search field (42 px), the view buttons (41 px), the hero's phone and WhatsApp links (43 px) and the width of short footer links (40–42 px) were all below the owner's minimum. They are 44 px now. The only box that stays smaller is the checkbox of the request form (20 px): its label is the target, and the label is 49 to 76 px tall.
- **The toolbar on a phone.** The order menu was squeezed to 26 px and the search field of the bundles page to 81 px, because one row could not hold them. The search field, the order and the view switch take a full row each now.
- **The dimming behind the open menu.** It was drawn inside the header, which blurs what is behind it, so it covered only the header's own height and the page stayed bright. It is a sibling of the header now and covers the whole screen. It also takes the click that closes the menu, so nothing under it opens.
- **Two text colours below the contrast minimum.** The secondary text `#6c7291` gave 4.29:1 on the page colour and the gold text `#b86a08` 4.12:1 on white. They are `#5b6182` (5.49:1 on the page colour, 6.04:1 on white) and `#9a5a06` (5.47:1 on white, 4.97:1 on the page colour).
- **Four cards in a three-column grid left one card alone on the second row.** The reasons and the reviews fill the row whatever their number: four in one row, two in two columns, one centred.
- **The quick actions of small screens covered the hero's phone and WhatsApp links at the top of the page.** The bar now slides in after the first screen.
- **The phone menu was a `details` element.** It could not be closed with Escape or by clicking outside, and the focus stayed on the button. It is a button and a panel now: Escape closes it and returns the focus, a click outside closes it, and the focus moves to the first link when it opens.
- **The questions were `details` elements with a fading answer.** Each question is a button with `aria-expanded` and `aria-controls`, each answer a region; several answers can be open at once.

## Decisions the agent made without the owner

1. **The categories view is the default and nothing else.** A visitor who orders by price expects the cheapest item first across the page, not inside each category; so ordering or searching shows all items, and asking for the categories again clears both.
2. **A price order puts items without a fixed price at the end.** «حسب الطلب» items have no place in a price order.
3. **The order of the home sections is website content, not a browser preference.** It is saved with the website settings and will be read from the server in M16.
4. **The hero and the closing band cannot be hidden.** They are the promise and the way to act on it.
5. **The first screen never waits for the reveal.** Only sections below the fold move.
6. **The height of an open answer is the one thing that animates besides transform and opacity.** A jump of the content below an opening answer looks unfinished.
7. **The public site follows the device's reduced-motion setting only.** A visitor has no motion switch of their own; the owner's switches stay in the panel.
8. **The marker replaces the static highlight of the current page.** Two highlights would be one too many.
9. **On a phone the toolbar gives the search field, the order and the view switch a full row each.** Three controls in one 342 px row leave the order menu unreadable.

## Data model

- `features/settings/model.ts`: `HomeSectionId`, `HOME_SECTION_IDS`, `homeSectionLabels`, and `Website.homeSections` (`{ id, visible }[]`, normalized like the other ordered lists).
- `features/website/components/home-sections.tsx`: `HomeSectionsEditor`, on the panel's drag-and-drop list.
- `features/site/model.ts`: `CatalogSort`, `CATALOG_SORTS`, `catalogSortLabels`, `sortViews` (pure, tested).
- `features/site/components/site-ui.tsx`: `CatalogToolbar`, `CatalogView` (`categories | grid | list`), and `FaqList` as an accordion.
- `features/site/components/site-shell.tsx`: `SiteMenu`, the navigation marker, the scroll state of the header and of the quick actions, and the page keyed by address.
- `features/site/use-reveal.ts`: the reveal of sections below the first screen.
- `lib/use-indicator.ts`: the marker hook moved here from `features/panel/use-indicator.ts`, which now re-exports it, because the site uses it too.
- `features/site/components/{home-page,products-page,services-page,bundles-page}.tsx` and `features/site/site.css`.

## Verification

`npx tsc --noEmit` and `npx eslint src` report nothing, and the production build compiles and type-checks.

The foundation tests pass 64 of 64; the two new ones cover:

- the home sections keeping the owner's order and visibility, dropping unknown identifiers and adding new ones at the end;
- the visitor's order being stable and keeping unpriced items at the end.

The other two web test files pass as well (identity 6, contract 3).

A headless Chromium flow passes 33 of 33 checks, with no browser errors:

- **Home:** the nine sections in their default order; the navigation marker behind the current page; the page transition; nine sections waiting below the fold and rising when reached; the header tightening after scrolling and relaxing at the top; a question opening with its answer visible and closing with its answer hidden.
- **Products:** the categories by default; the price order ascending; the list view; back to the categories with the order reset; the search filtering to one item.
- **Services and bundles:** the categories by default; the name order; the list view; the price order descending.
- **The panel to the site:** the nine rows of the editor with a drag handle; hiding the services and lifting the questions to the top; the site reading that order; the default order restored.
- **Phone:** the menu closed with the quick actions hidden; the menu opening with the focus on the first link; the whole page dimmed behind it; Escape closing it and returning the focus; a click outside closing it without opening a link under it; the quick actions appearing after the first screen; every control on eleven pages at least 44 px, a checkbox being measured by its label.
- **Contrast:** the secondary text and the gold text at 4.5:1 or more on the page colour and on white.
- **Less motion:** no reveal, no animation and no transition.
- **Every page:** no sideways scrolling at 1440, 1000 and 390 px.

The panel's flow still passes 61 of 61. The smoke run loads 25 routes at 1440 px and 390 px: 23 answer 200 with no script error and no sideways scrolling; `/design-system` and `/identity` answer 404 in a production build, which is what their pages do outside development.

Page weight, as gzipped script bytes in the local production build: site home `/` 252 KB (17 scripts, 7 KB less than before), panel pages 308 KB (4 KB more, for the sections editor), panel home 374 KB, analytics 446 KB.

## Limits

- Nothing was measured on a real phone or a slow connection. Contrast was computed for the two colours that changed, not audited for the whole site.
- The reveal needs JavaScript to hide the sections below the fold; without it every section is visible, which is the right fallback.
- The visitor's order and view last for the visit only. The owner's arrangement of the home page is stored in the browser with the other preview settings until M16.
- The browser flows live outside the repository; moving them into the repository and into CI is part of M18.
- The owner has not yet accepted the panel or the site. Until then M16 does not start.

## Next

The owner's acceptance of the panel and of the site, then M16: the server. The contract review of ADR-0019 and the hosting decision of ADR-0014 come first.
