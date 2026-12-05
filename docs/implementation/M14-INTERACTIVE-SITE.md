# M14 — The interactive site and the insects

Status: applied in the design preview, pending owner acceptance. On 2026-12-04 the owner asked for a platform that is professional, real and interactive. The gap review ([REV-002](../reviews/REV-002-PRODUCT-GAP-REVIEW-2026-12-04.md)) rated the site's interaction at 1.5 of 5 and proposed three milestones; the owner chose their order (media, then the interactive site, then panel charts) and chose the insects as a subtle background. This milestone is the second of the three; M15 follows, delivered and tested before it starts.

## What the owner decided

| Question | Answer |
|---|---|
| Order | M13 media, then M14 interactive site and insects, then M15 panel charts; the server (M16) later |
| Insects | A subtle background: a few small, semi-transparent insects moving slowly; a switch for the owner; nothing when the visitor asks for less motion |

The list of tools and the way they are built are a proposal of the gap review, not a decision of the owner; they are recorded in [ADR-0025](../governance/DOC-018-ADR.md) as proposed.

## What was added to the site

| Tool | What it does | Where | When it is not shown |
|---|---|---|---|
| Service guide «مُرشِد الخدمة» | Three questions (what kind of service, which area, a fixed price or not), then up to six services that fit, each with a link that opens the request form with the service and the area filled in. The question of each step takes the focus when the step changes. | Home, services | No published service or category, or the switch is off |
| Coverage check «فاحص التغطية» | The visitor types an area. It says whether the area is on the owner's coverage list, and offers a link to the request form with the area filled in. | Home, contact | The owner has no coverage area, or the switch is off |
| Bundle calculator «حاسبة الباقات» | The visitor picks a bundle with a fixed price and a quantity from 1 to 99, and sees the total at the published price, with a link to the request form carrying the bundle and the quantity. | Bundles | No bundle with a fixed price, prices hidden, or the switch is off |
| Counters «عدّادات الأرقام» | The figures the owner wrote count up from zero when they come into view. Everything around the number stays as the owner wrote it. | Home, about us | The switch is off, or the visitor asks for less motion |
| Reviews slider «شرائح التقييمات» | One review at a time, with arrows, dots and a pause button. It moves every seven seconds and stops while the pointer or the keyboard focus is inside it. | Home | Fewer than two reviews, or the switch is off (the reviews are then shown as a grid, as before) |
| Question search «بحث الأسئلة الشائعة» | Filters the owner's questions while the visitor types, and says how many match. | Questions | Fewer than two questions, or the switch is off |
| Request tracking «تتبّع الطلب» | The visitor enters the reference number and the phone number the request was made with, and sees the status, the steps, the date, the area, the lines, and the quote if one was sent. | `/track`, linked from the footer and from the request confirmation | The switch is off: the page says tracking is not available, and the links are removed |

Rules that hold for every tool:

- It shows only what the owner entered, and it hides itself when there is nothing to show.
- It makes no claim about results, timing or prices the owner did not enter. The calculator's total is labelled as arithmetic on the published price, not an offer.
- Tracking needs both the reference and the phone number to match, and it does not say which of the two was wrong.
- Everything is worked out in the visitor's browser from the preview's own data. No outside service, no analytics, no tracking script.

## The insects

- Five small drawn silhouettes (ant, fly, roach, mosquito, moth) move slowly on curved paths behind the hero. In the «نشط» level there are nine.
- They are a background: they never take a click or a key press, and they are hidden from assistive technology.
- They pause while their section is off the screen.
- They are not drawn when the visitor asks for less motion, or when the browser cannot move an element along a path.
- The owner chooses the level («إيقاف»، «هادئ»، «نشط») and the pages: the home hero, and the heads of the pages he ticks.

## What the owner can do in the panel

Website → «التفاعل»: seven switches, one for each tool, the level of the insects, and the pages where they appear. The changes apply to the site when the settings are saved.

## Data model

- `Website`: `showGuide`, `showCoverageCheck`, `showBundleCalculator`, `showCounters`, `showReviewsCarousel`, `showFaqSearch`, `showTracking` (all on by default), `insects` (`off`, `calm` or `active`; default `calm`), `insectPages` (default: the home page only).
- The tools read the owner's data through pure functions in `features/site/model.ts`, which the tests load directly: matching an area, choosing the services of the guide, the total of the calculator, the address of a link into the request form, finding a request by reference and phone, and the number inside a figure.

## Fixes found while testing

- **The insects froze the page.** In the headless browser used for testing (no graphics card, software drawing), the page's main thread was blocked for five to seven seconds after it loaded. The block came from how that browser handled the insect's animated position on its path while the insect was a layer of its own. The hint that makes each insect a layer now sits on `transform` instead of on the path property. The block is gone and the movement runs at 60 frames a second; the only long task left in the trace, about one and a half seconds, is the test closing the browser. The cause was found by measurement in that browser only.
- **The guide lost the focus.** The code gave the focus to the heading of the step that was about to be removed. The focus now moves to the heading of the new step after it is drawn, and not on the first question.
- **The counter showed the final figure, then jumped back to zero** when the figures came into view. It now waits at zero until the figures are in view, and counts from there. The page that arrives still carries the owner's figure, so a visitor without the counter sees it as written.
- **The request form kept the answers of the previous address** when it was opened again with a different link, for example with the back button. A new address now opens a fresh form.
- **The sticky header could cover what the browser scrolls into view** (a control that takes the focus, a link target). The site now leaves room for the header when it scrolls.

## Verification

`npx tsc --noEmit` and `npx eslint src` report nothing. The foundation tests pass 46 of 46. The six new tests cover: the coverage check answering from the owner's list only; the guide offering published services of the chosen category, priced ones first; tracking needing both the reference and the phone number; a figure keeping everything around its number while the counter moves the number; the switches and the insects stored as the owner set them; and the question search matching the words of a question or of its answer.

A headless Chromium flow passes 36 of 36 checks, from the panel to the site:

- **Insects:** five in the calm level; curved paths; slow movement; the element under an insect is the page's own, so nothing is blocked; they pause when the hero leaves the screen and resume after; a page the owner did not choose has none; nine on the home page and on «من نحن» in the active level; none in the off level; back to calm on the home page only; and with reduced motion no insects, no counters and no automatic movement.
- **Counters:** the figure waits at zero while it is below the first screen, counts from zero to the owner's figure when it comes into view, and ends at what the owner wrote.
- **Reviews:** three slides and three dots; the next and previous arrows; the dots; the pause button holding the slider for more than seven seconds; and the automatic movement after seven seconds.
- **Coverage check:** a listed area, an unlisted area and an empty field; and the link of an unlisted area opening the request form with the area filled in.
- **Service guide:** three steps with the focus on each new question; with «نعم» only priced services and a link that carries the service and the area; the link opening the request form with both filled in; and «لست متأكداً» with an unlisted area showing all services up to six.
- **Bundle calculator:** the total is the published price times the quantity, and the link opens the request form with the bundle and the quantity.
- **Question search:** it filters, says how many match, shows a message when none match, and restores all questions when cleared.
- **Tracking:** an empty field, a number that does not match, then the right request with its steps; the quote linked to the request; the status changing after it is changed in the panel; and a new request from the site with its tracking link.
- **Panel:** the «التفاعل» tab with seven switches, three levels and eight pages; and turning the seven tools off removes them from the whole site.
- **Phone:** no horizontal scrolling on six pages, and every button of the new tools at least 44 px high.

The earlier flows still pass: demo 24, management 21, sales and operations 22, site request 9, design rules 41, media 40 and 9.

The other two web test files pass as well (identity 6, contract 3).

## Limits

- Everything is worked out in the visitor's browser from the data of that browser. The tracking page shows the requests stored in the same browser, and says so. With the server (M16) the same tools read the server's data; that needs the contract revision of ADR-0019.
- The insects are drawn by hand in the code. No licensed insect artwork was found, so they are plain silhouettes.
- On a phone the insects are rarely in view, because the paths are scaled to fill the section and only the middle of them is on the screen.
- The stall was measured in a headless browser with software drawing. Nothing was measured on a real phone or computer with a graphics card.
- The page weight after M13 and M14 has not been measured.
- The owner has not yet accepted the tools, or said which of them to keep.

## Next

M15: charts and decision aids in the panel. Then M16, the server.
