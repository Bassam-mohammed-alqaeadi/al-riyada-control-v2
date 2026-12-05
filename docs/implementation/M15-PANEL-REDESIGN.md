# M15 (redesign) — The panel the owner arranges: cards, columns, records beside the list

Status: applied in the design preview, pending owner acceptance. The owner rejected the first M15 panel on 2026-12-05 and gave the order for the rest of the work: the panel, then the public site, then the backend, each at professional quality. This document records what changed in the panel after that rejection. The first M15 delivery is described in [M15-PANEL-DECISIONS](M15-PANEL-DECISIONS.md); the decisions are proposed in [ADR-0027](../governance/DOC-018-ADR.md).

## What the owner asked for

| Point | What it means here |
|---|---|
| Flexibility | The owner arranges the interface: which cards and columns appear and in what order; a record opens beside the list instead of covering it; the panel works on a phone |
| Professionalism | One table, one side panel, one menu and one confirmation for every screen; no dead code, no screen that scrolls sideways |
| Professional animation | Motion that is short, calm and purposeful; it never moves layout, and it stops for anyone who asks for less motion |
| Order | Panel, then public site, then backend (M16). M16 does not start before the panel and the site are accepted |

## What changed

### Records beside the list

- A record opens in a side panel (`PanelSplit` + `PanelSide`) instead of a pop-up. On a wide screen the panel stands beside the list, so the list stays usable: the open row is marked, the previous and next buttons walk through the rows of the page, and the panel can be widened to the whole width.
- The panel's width can be dragged or changed with the arrow keys (360–760 px, 480 px by default) and is remembered.
- On a tablet and a phone the same panel is a sheet over the whole screen, with a back button.
- A form always takes the whole width: new and edited requests, quotes, customers, catalog items, categories and team members. A form opened from inside another panel (a new category from the item form) is a sheet over the whole screen, so that two forms never stand side by side.
- The panel is a native dialog: as a sheet it is modal (the page behind it is inert); beside the list it is not. Escape closes it and the focus returns to the control that opened it.

### Tables the owner controls

- One table component (`PanelTable`) serves sales, customers, the catalog and the activity log. It sorts, marks the open record, opens a record when its row is pressed, and carries selection and row actions.
- The «الأعمدة» menu lists the columns of the table: each can be shown or hidden and dragged into a new order; «إعادة الترتيب الافتراضي» brings the default back. The choice is remembered per table.
- A narrow table drops its least important columns (at a table width of 900 px or less the third priority, of 720 px or less the second), then its row actions (560 px or less, where pressing the row itself opens the record). It never scrolls sideways and never spills over the side panel.
- On a phone each row is a card: the title, the status beside it, the other values with their labels, and the actions.

### The home page as cards

- The home page is a board of seven cards: business figures, what needs attention, how business is going, last published, setup steps, panel sections and shortcuts.
- «تخصيص البطاقات» opens the arrangement mode: a card can be dragged by its handle (mouse, touch, or keyboard: space, then the arrow keys), moved with the arrow buttons, or hidden. Hidden cards are listed below and return to their place when shown again. «الترتيب الافتراضي» restores the default. The arrangement is remembered.

### Motion

- One marker slides to the active item of the sidebar, of every tab bar and of every segmented control. It is placed by a hook that writes CSS variables and keeps nothing in React state, so moving it never re-renders a list. The first placement happens without a transition.
- Figures count from zero the first time they appear and from their previous value afterwards (700 ms). The final value is what the server rendered, so it is there without JavaScript and under reduced motion.
- The scale is 120, 200, 300 and 450 ms on transform and opacity only. Nothing animates layout. With «الحركة: مخفضة», or with the device's own reduced-motion setting, every transition and animation stops.
- «تفضيلات العرض» in the top bar holds the theme (light, dark, system), the density (compact, comfortable) and the motion setting, next to the same choices in the settings.

### Notifications

- The bell's list has two tabs, «الحالية» and «السجل», with the moving marker. The clock that decides what is still waiting moves once a minute. «تعليم الكل كمقروء», hiding one notification and clearing the history are in the list.
- The number on the bell is the number of unread rows in the current list. What is only in the history (a deleted request, an answered quote) no longer counts, so the number and the list always agree.

### Confirmations

- Deleting a request, a quote or a customer, and clearing the activity log, ask in a centred modal (`PanelModal`). Escape closes the question and leaves the record open. The side sheet (`PanelDrawer`) is gone.

### Screens moved to the shared parts

| Screen | What it uses now |
|---|---|
| Sales, customers | `PanelTable`, the column menu, the side panel, the confirmation modal, counting figures |
| Catalog | The same table and panel; the categories and their editor live inside the panel |
| Settings | The category list and its editor stand side by side |
| Team | The member form opens in a wide panel |
| Activity | The shared table with the column menu, and the modal for clearing the log |
| Website | The tab bar and the insect setting carry the moving marker |
| Analytics | The figures count; the period control carries the marker |

## Decisions the agent made without the owner

1. **A record opens beside the list, not over it.** The list stays visible and usable; on small screens the panel is a sheet because there is no room for both.
2. **A form takes the whole width.** A form beside a squeezed list is harder to fill than a form with the width of the page.
3. **Columns drop by priority, then the row actions, before the table scrolls.** A table that scrolls sideways hides its own actions; a table that drops its least important columns does not.
4. **A hidden card keeps its place in the order.** It returns to where it was when it is shown again.
5. **The bell counts the current list only.** A number that disagrees with the list it opens is worse than a smaller number.
6. **Destructive actions ask in a modal.** The question is the only thing on screen that can be answered.
7. **Drag and drop uses the packages already approved in ADR-0024** (`@dnd-kit/core`, `sortable`, `utilities`), fetched the first time an arrangement starts. No library was added.
8. **Preferences stay at version 1.** The new fields (`home`, `tables`, `sideWidth`) are optional; a stored record without them reads as the defaults.
9. **The website's short lists keep their up and down buttons.** The steps, reasons, figures, reviews, questions and cases are lists of a few rows; the buttons work with a keyboard and a finger without a drag mode. Dragging stays for the home cards, where the order is the point.

## Data model

- `features/panel/arrangement.ts`: `arrange`, `defaultArrangement`, `emptyArrangement`, `isDefaultArrangement`, `withHidden`, `withMoved`. An arrangement is a list of identifiers and a list of hidden identifiers; an identifier the screen does not know keeps its place at the end, and a locked column is always shown.
- `features/panel/columns.tsx`: `PanelColumn`, `useColumns`, `useArrangement`, `PanelColumnMenu`. `features/panel/data-table.tsx`: `PanelTable`. `features/panel/widgets.tsx`: `WidgetBoard`. `features/panel/side.tsx`: `PanelSplit`, `PanelSide` (the `modal` prop forces the sheet). `features/panel/menu.tsx`: `PanelMenu`, `useMenuClose`. `features/panel/display-menu.tsx`: `PanelDisplayMenu`. `features/panel/use-indicator.ts`. `features/panel/motion.tsx`: `PanelCount`. `features/panel/sortable.tsx` and `sortable-lazy.tsx`: `SortableList`.
- `lib/preferences/definition.ts`: `Preferences` gains `home`, `tables` and `sideWidth`, with `normalizeArrangement`, `normalizeTables`, `normalizeSideWidth`. The version and the storage key are unchanged.
- `features/notifications/model.ts`: `unreadCount` counts the unread, not hidden rows of the current list.
- `features/panel/ui.tsx`: `PanelModal` replaces `PanelDrawer`. `features/panel/table-ui.tsx` loses `SortableTh` (the shared table sorts).
- `features/panel/panel.css`: the whole design system was rewritten. The sidebar's footer is `.rp-sidebar-foot`; the side panel's is `.rp-side-foot`.

## Fixes found while testing

- **The sidebar's footer was a light box with its controls in a row.** It shared the class `.rp-side-foot` with the side panel's footer, and the later rule won. The sidebar's footer has its own class now.
- **Every table was at least 660 px wide.** A global rule in `globals.css` (`table { min-width: 660px }`, written for the first dashboard) applied to the panel's tables too, so a table beside the open panel spilled under it. `.rp-table` sets `min-width: 0`.
- **The bell's number could exceed the list.** An unread notification whose record was deleted stayed in the history and was counted. It no longer counts.
- **The label and the number of a small figure card were on one line.** They stack now.
- **The search box inside its 44 px bar was 22 px tall.** The input fills the bar now.

## Verification

`npx tsc --noEmit` and `npx eslint src` report nothing, and the production build compiles and type-checks.

The foundation tests pass 62 of 62; the three new ones cover:

- an arrangement keeping the identifiers it does not know and never hiding a locked column;
- moving and hiding an identifier keeping the rest of the arrangement, and the default arrangement;
- preferences keeping arrangements and the side width within their limits.

One assertion changed with the bell: an unread item that is only in the history no longer counts. The other two web test files pass as well (identity 6, contract 3).

A headless Chromium flow passes 61 of 61 checks:

- **Home:** the seven cards; the figures count to their values; the arrow button moves a card and the order survives a reload; hiding a card, the list of hidden cards, showing it again in its place; the default order; dragging with the keyboard; leaving the arrangement mode.
- **Sales:** six columns; hiding a column from the menu, the count on the button, the choice after a reload, the default order; a row opens the record beside the list with the list still visible; the open row is marked; next and previous; the width by keyboard; the wide mode and back; Escape; the quote form in the wide panel; the delete question closes with Escape while the record stays open, and the confirmed delete removes the row.
- **A 1280 px laptop:** the full table without the panel; with the panel the table fits its column and the row actions move into the panel.
- **Customers, catalog, team, settings:** the record beside the list, next, the forms, the media manager inside the record, the categories inside the panel and beside the list in the settings, and the new-category sheet opening above the item form and closing with Escape while the form stays.
- **Menus:** the notifications list and Escape; the three display choices and their effect; back to the defaults.
- **Tablet (1000 px):** the panel is a sheet over the whole screen.
- **Phone (390 px):** rows are cards; the row buttons, the top bar buttons and the search bar are at least 44 px tall; no horizontal scrolling on the list, the record or the home page.

A smoke run loads 25 routes at 1440 px and 390 px: 23 answer 200 with no script error and no sideways scrolling; `/design-system` and `/identity` answer 404 in a production build, which is what their pages do outside development.

Page weight, as gzipped script bytes in the local production build:

| Page | Scripts | Gzipped |
|---|---|---|
| Site home `/` | 17 | 259 KB |
| `/admin/sales`, `/admin/customers`, `/admin/catalog` | 17 | 304 KB |
| `/admin` | 18 | 371 KB |
| `/admin` while arranging the cards | 20 | 386 KB |
| `/admin/analytics` | 19 | 442 KB |

The panel pages carry about 6 KB more than in the first M15 delivery. The home page carries the chart chunk (132 KB) from the start, because the summary card now stands above the fold; before the redesign it was fetched only when the summary came within 240 px of the screen. The drag-and-drop chunk is 1 KB: the library itself is already in the panel's shared bundle, because the media manager uses it.

## Limits

- The arrangements, the side width and the display choices are stored in the browser, like the rest of the preview. Another browser or device starts from the defaults, and there is no member login yet, so the arrangement is per browser and not per person.
- Nothing was measured on a real phone or a slow connection, and contrast was not measured.
- The browser flows live outside the repository; moving them into the repository and into CI is part of M18.
- The owner has not yet accepted the panel. Until then M16 does not start.

## Next

The public site, to the same standard, is in [SITE-REDESIGN](SITE-REDESIGN.md). After both are accepted: M16, the server. The contract review of ADR-0019 and the hosting decision of ADR-0014 come first.
