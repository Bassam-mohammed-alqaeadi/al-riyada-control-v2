# M15 — The panel that decides: analytics, notifications, tables and record search

Status: applied in the design preview, pending owner acceptance. On 2026-12-05 the owner asked for a second gap review ([REV-003](../reviews/REV-003-PRODUCT-GAP-REVIEW-2026-12-05.md)) and then ordered the agent to act as the platform's full, independent developer and to carry out REV-003's milestones M15 to M18 to professional quality, accuracy, high performance and modern design, each delivered and tested before the next. REV-003 rated the panel's decision layer at 1.5 of 5: no charts, no sorting, no paging, no record search, and notifications that could not be read. This milestone is the first of the four. The owner rejected this delivery on 2026-12-05; the panel was redesigned afterwards and is described in [M15-PANEL-REDESIGN](M15-PANEL-REDESIGN.md), which supersedes the parts of this document that concern tables, pop-ups, the home page and the notifications list.

## What the owner decided

| Question | Answer |
|---|---|
| Who develops the platform from here | The agent, as the full and independent developer |
| Order | M15 panel decisions, M16 server, M17 daily operations, M18 launch; each delivered and tested before the next |
| Standard | Professional quality, accuracy, high performance, modern design |

REV-003 §9 lists nine decisions that still await the owner. Three of them concern M15 (which charts first, whether financial values are shown and to whom, a table library or a small helper). The agent made the choices that the review proposed and recorded them in [ADR-0026](../governance/DOC-018-ADR.md) as proposed. No library was added (ADR-0015): the charts use `recharts` 3.11.3, installed in M13 with the owner's approval (ADR-0024).

## What was added to the panel

### A tenth section: «التحليلات»

| Part | What it shows |
|---|---|
| Four headline figures | Requests, quotes, value of quotes and new customers in the period, each with the change against the period before it |
| الطلبات عبر الزمن | Requests per day as an area; the previous period as a dashed line |
| الطلبات حسب الحالة | Where the requests stand (ring) |
| قيمة العروض حسب الحالة | Value of quotes in each status (columns, in the panel's currency) |
| مسار الطلبات | How many requests reached each stage of the work (funnel). A request that reached a later stage counts as having reached the earlier ones; cancelled requests are left out |
| أكثر الخدمات والمنتجات طلباً | Ranked by the quantity asked for |
| الطلبات حسب المنطقة | The areas with the most requests |
| العملاء الجدد حسب النوع | Individuals, companies and establishments, government bodies (ring) |
| النشاط حسب القسم | Number of actions recorded in each section (team access only) |
| النشاط حسب العضو | Who did the recorded actions (team access only) |

The toolbar holds the period (7 days, 30 days, 90 days, or a custom range with two dates), a switch for the comparison with the previous period of the same length, and «تصدير CSV».

Rules that hold for the section:

- Every chart carries a sentence that says what it shows, for anyone who cannot see the drawing.
- The section is open to a member who may open sales or customers; a member with catalog access only does not see it. Figures, charts and CSV rows that belong to a section the viewer may not open are left out.
- The figures are computed from the preview's own data by pure functions in `features/analytics/model.ts`, which the tests load directly. Nothing is fetched and nothing is estimated.

### A summary on the home page

«كيف تسير الأعمال» shows the last 30 days in one card: a sentence with the number of requests and quotes, the trend of requests as a small chart, and where the requests stand. It is shown to whoever may open sales and analytics.

### The notifications bell

- The bell in the top bar carries the number of unread notifications.
- The list shows what the data calls for, most urgent first: a request waiting for review (with its reference), a quote about to expire or expired, a quote not sent, and unpublished catalog items. It lists only what belongs to sections the member may open.
- Opening a notification marks it read and opens the record it is about.
- «السجل» shows what was read before, with «أُخفي» beside what was hidden. «تعليم الكل كمقروء» marks the list. «مسح السجل» asks for confirmation and clears this browser's history only.
- Escape or a click outside closes the list.

### Sorting and paging

- The column headers of the requests, quotes and customers tables sort the table. Numbers, dates and Arabic text compare properly, and empty cells stay at the bottom.
- The pager appears when there are more than 10 rows. It says what is shown («عرض 1–10 من 11»), the page («1 / 2»), and offers 10, 25 or 50 rows a page. Changing a filter goes back to the first page.
- The header tells assistive technology the sort state (`aria-sort`).

### Record search

- The quick palette (Ctrl/Cmd+K, or the search box in the top bar) now searches the records the viewer may open: requests, quotes, customers and catalog items, by reference, name, phone, area or the lines of the request. A record whose name begins with what was typed comes first.
- Choosing a record opens its section with that record's screen open.

### Deep links

`?open=` names a record: `/admin/sales?tab=requests&open=RQ-0005`, `/admin/sales?tab=quotes&open=QT-0004`, `/admin/customers?open=<id>`, `/admin/catalog?tab=products&open=<id>`. A link that names a record reopens the screen even when its section is already open.

## Decisions the agent made without the owner

1. **Who sees analytics.** A member sees the section when he may open sales or customers; catalog access alone does not grant it.
2. **What the CSV carries.** Only the rows of sections the viewer may open.
3. **What hiding a notification means.** It leaves the bell's current list, stays in the history, and comes back unread when its wording changes. The unread count and «تعليم الكل كمقروء» ignore hidden items.
4. **How record results are ranked.** A record whose name begins with the term comes before one that only mentions it.
5. **The title of a waiting request's notification** carries the request's reference.
6. **The phone layout.** The top bar's search becomes a 44 px button, and the notification list spans the screen under the top bar.
7. **When the chart library is fetched.** Only when the analytics section is opened, or when the home summary comes within 240 px of the screen; the other sections do not carry it.
8. **A chart of who did what** («النشاط حسب العضو»), shown only to whoever may open the team section.

## Data model

- `features/analytics/model.ts`: `resolvePeriod`, `summarize`, `conversion`, `dailySeries`, `countBy`, `sumBy`, `topBy`, `quoteValue`, `dayKey`, `addDays`, `daysBetween`, `withinRange`, `placement`, `change`, `rate`, `totalsToRows`. The components are `charts.tsx`, `funnel.tsx`, `analytics-page.tsx`, `analytics-summary.tsx` and `analytics-lazy.tsx`.
- `features/notifications/model.ts` and `store.ts`: `NotificationItem` (with `read` and `dismissed`), `buildNotifications`, `mergeNotifications`, `unreadCount`, `markRead`, `markAllRead`, `dismiss`, `normalizeNotifications`, `relativeTime`. The history keeps up to 100 items; the bell lists up to 12.
- `features/panel/table.ts` and `table-ui.tsx`: `compareCells`, `sortRows`, `pageRows`, `toggleSort`, `PAGE_SIZES`, and the `useTableView` hook with `PanelPager` (`SortableTh` was replaced by the shared table in the redesign).
- `lib/search.ts`: `normalizeSearch`, `matchesSearch`, `compactSearch`. `lib/use-reduced-motion.ts` and `lib/use-near-viewport.ts`.
- `features/settings/model.ts`: `SectionId` has ten sections (`analytics` added). `features/team/model.ts`: `accessFor("analytics")`.
- `features/panel/panel.css`: the bell and its list, palette groups and empty state, sortable headers, the pager, the analytics toolbar, figures and charts, and the phone rules.

## Fixes found while testing

- **The notification list was off the screen on a phone.** A card's own positioning overrode the list's anchoring, so it opened 293 px to the side. The list now anchors to the bell's wrapper.
- **The top bar overflowed on a phone.** The search box was a flex item that would not shrink below its content. It now may shrink, and on a phone it collapses to a button.
- **A deep link did nothing when its section was already open.** The screens are now keyed on the record named in the address, so the link reopens it.
- **A waiting request's notification did not say which request.** The title now carries the reference.
- **Charts inside a card on the home page** looked like a card in a card. They are plain figures with captions now.
- **Count axes showed fractions** (2.25 requests). Count axes are whole numbers.
- **The chart of actions by section was unreadable** as columns with long names. It is a ranked bar chart now, and each bar's label column is sized to the names.
- **The value of quotes could crowd its card on a phone.** Its size now follows the screen width.
- **The chart library was loaded with every section of the panel** (the home summary is on the home page). It is fetched on demand now. The first attempt broke two rules at once (state set inside an effect, and a browser-only import in a server component); the hook uses `useSyncExternalStore` and the import sits in a client wrapper.
- **The «عملاء جدد» figure was hidden from a member who may open customers but not sales.** Each figure now follows its own section.
- **The message shown to a member without access named the catalog** as a way in, although catalog access alone does not open the section. The message now matches the rule, and an unreachable second message was removed.

## Verification

`npx tsc --noEmit` and `npx eslint src` report nothing, and the production build compiles and type-checks. The foundation tests pass 59 of 59; the 13 new ones cover:

- a period being a whole number of calendar days, with a previous period of the same length;
- placement, change and rate never inventing a figure;
- the daily series keeping every day, with the same day of the previous period beside it;
- breakdowns keeping the chosen order, ranking by figure and counting their records;
- the request funnel;
- the headline figures and quote values following the lines;
- sorting of numbers, ISO dates and Arabic text, with empty cells at the bottom;
- paging clamping the page into range and reporting what is shown;
- notifications listing what the data calls for, most urgent first, and only for sections the member may open;
- the notification history keeping what was read, hiding what was dismissed, and not changing when nothing did;
- a stored history dropping anything that does not fit the record shape;
- relative time in Arabic;
- search ignoring letter forms, diacritics and digit shapes, and matching every word in any order.

The other two web test files pass as well (identity 6, contract 3).

A headless Chromium flow passes 46 of 46 checks:

- **Bell:** six unread; the list matches the count; new requests first with their links; opening one opens the record and marks it read; the history keeps everything; mark all read; hiding one shortens the list and leaves it in the history marked «أُخفي»; Escape closes.
- **Record search:** a request reference, the same reference without its dash, a customer name (the customer before his requests), a catalog item, no results, and Escape. Each result opens its record.
- **Tables:** ascending, descending and back to the original order; date sorting by time, not by text; no pager at 10 rows; at 11 rows «1–10 من 11», page 2 with the last row, and 25 rows a page showing all.
- **Analytics:** four figures and nine charts; the figures come from the panel's data; the default 30-day period; two lines with the comparison; the tooltip; the 7-day period; a custom range; the comparison switch; the CSV file with its numbers; dark mode; no horizontal scrolling.
- **Home summary:** the last 30 days, two figures and one chart.
- **What each member sees:** a viewer sees the sales and customers figures without the team charts, and his CSV has no team rows; a catalog editor sees no analytics entry, no home summary, and a message that says he has no access; the owner view comes back.
- **Phone (390 px):** one column, no horizontal scrolling, and the notification list inside the screen.

The earlier flows still pass: demo 24, management 21, sales and operations 22, site request 9, design rules 41, media 40 and 9, interactive site 36.

Page weight, measured for the first time since M13 as gzipped script bytes in the local production build:

| Page | Scripts | Gzipped |
|---|---|---|
| Site home `/` | 17 | 259 KB |
| `/admin/sales`, `/admin/customers` | 16 | 298 KB |
| `/admin` before the summary's chart is fetched | 16 | 234 KB |
| `/admin` with the chart | 18 | 366 KB |
| `/admin/analytics` | 18 | 435 KB |

The chart library is one chunk of 132 KB for all the chart types together, fetched only where it is used. REV-003 §7 estimated 45–50 KB for a single type after tree-shaking, from published figures; that was not measured here.

## Limits

- Everything is worked out in the browser from the data of that browser. With the server (M16) the same helpers read the server's data; that needs the contract revision of ADR-0019.
- There is no login yet. «النشاط حسب العضو» shows who the preview's activity log names, which is not proof of who did an action.
- The owner has not decided whether financial values are shown and to whom (REV-003 §9). They are shown now to whoever may open sales.
- Page weight was measured on a local build in a headless browser. Nothing was measured on a real phone or a slow connection, and images and fonts are not included.
- Contrast was not measured.
- The browser flows live outside the repository, in the working directory of the test machine. Moving them into the repository and into CI is part of M18.

## Next

M16: the server. The contract review of ADR-0019 and the hosting decision of ADR-0014 come first.
