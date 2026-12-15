# M13 — Pictures and videos of items and of the website

Status: applied in the design preview, pending owner acceptance. On 2026-12-04 the owner asked for a platform that is professional, real and interactive, with places in the site where pictures and videos of services and products are shown, uploaded by him and optional. He then chose the order of work (media, then the interactive site, then panel charts), approved a set of libraries, and chose the full media scope. This milestone is the first of the three; M14 and M15 follow, each delivered and tested before the next.

## What the owner decided

| Question | Answer |
|---|---|
| Order | M13 media, then M14 interactive site and insects, then M15 panel charts; the server (M16) later |
| Libraries | Recharts, yet-another-react-lightbox, Embla, react-dropzone, @dnd-kit/core, browser-image-compression; no motion library |
| Media scope | Item page, cards in lists, a «أعمالنا» before/after page, a hero picture or video; a global switch per media type and a switch per item |

The decisions are recorded in [ADR-0024](../governance/DOC-018-ADR.md).

## Where media appears

| Place | What is shown | When nothing is uploaded |
|---|---|---|
| Item page | A swipeable strip of the item's pictures with arrows, thumbnails and a counter; a click opens the full-screen viewer. Videos play below the pictures, each with a still picture to show before it plays. PDF files stay as links. | The category icon, as before |
| Cards in lists (home, products, services, categories) | The first picture of the item, as a small preview copy | The category icon, as before |
| Home hero | One picture or one video behind the hero text, under a dark veil that keeps the text readable. A video starts muted and loops, and has a pause button; with reduced motion it stays on its first frame. | The navy background, as before |
| «أعمالنا» page (`/works`) | The owner's before/after cases. Each case shows the «before» picture with the «after» picture uncovered by a handle that a finger, a mouse or the keyboard moves, and a button that opens both pictures in the full-screen viewer. | The page says there is nothing to show, and it is not in the menu |

Nothing is shown without a file the owner uploaded or linked. The layout is the same with and without media.

## The switches

- **Whole site** (Website → «الصور والفيديو»): pictures of products and services, videos of items, the hero picture or video, and the works page. Each is a switch; all are on by default.
- **Per item** (the item editor, «ما يظهر للزائر»): pictures of this item, videos of this item.
- A switch only hides what was uploaded. The works page leaves the menu when it has no case with both pictures, or when its switch is off.

## What the owner can do in the panel

- **Upload by click, drag and drop, or paste** (react-dropzone). The area says what it accepts and rejects unsupported files with their names.
- **Reorder** by dragging the grip, with the arrow buttons, or from the keyboard (Space, an arrow key, Space).
- **Describe each picture** for visitors who cannot see it. The description becomes the alternative text; without one the item's name is used.
- **Smaller files**: a large photo is recompressed before it is stored (at most 1920 px and about 1.2 MB), and a small preview copy is made for cards and thumbnails. A video gets a still picture for its first frame. A file that cannot be prepared is stored as it was picked.
- **Hero**: one picture or one video. A new file replaces the current one. A YouTube or Vimeo link is refused there, because a video service cannot play quietly behind the text or be paused from the page.
- **Cases**: each case has a title, an optional text, and two pictures; the first is «before» and the second is «after». Deleting a case deletes its two pictures when the settings are saved.

## Data model

- `CatalogItem`: `show_images`, `show_videos` (default on).
- `CatalogMedia`: `alt`, `thumb_url`, `poster_url`.
- `Website`: `showGallery`, `showVideos`, `showHeroMedia`, `showWorks`, `cases[]`, and the new page id `works`.
- Website media (hero and cases) is kept with the service media under reserved identifiers (`site-hero`, `site-case-<id>`), so it is stored, backed up and restored with the catalog and never appears as an item.

## Libraries

Installed in `apps/web` with exact versions (ADR-0024): `react-dropzone` 20.2.1, `@dnd-kit/core` 6.3.1 with `@dnd-kit/sortable` 10.0.0 and `@dnd-kit/utilities` 3.2.2, `browser-image-compression` 2.0.2, `embla-carousel-react` 8.6.0, `yet-another-react-lightbox` 3.33.1. `recharts` 3.11.3 is installed for M15 and is not used yet. The compression library is loaded only when a photo is picked.

## Demo content

The demo now also shows the website's own places: one drawn picture for the hero and two cases with a «before» and an «after» picture, all labelled «تجريبي» with `demo-` identifiers. They load with the rest of the demo and are removed with it.

## Fixes found while testing

- The arrow buttons changed the order on the site but not in the panel, because the panel drew the stored order and not the owner's order. The panel list is now sorted by the owner's order.
- The thumbnail strip was drawn inside the picture frame and was cut off. It now sits under the frame.
- «مسح بيانات المعاينة» emptied the whole catalog, including items and pictures the owner had entered himself. It now removes demo rows and demo pictures only, which is what the demo rules have always said.
- The preview counts as empty only when it holds no items and no media at all, so the demo is never loaded over a hero picture the owner uploaded.

## Verification

`npx tsc --noEmit` and `npx eslint .` report nothing. The foundation tests pass 40 of 40 (six new tests: the switches, the website media places, picture descriptions, stored media fields, website settings, demo pictures and clearing).

A headless Chromium flow for the media passes 40 of 40 checks, from the panel to the site: the demo hero picture and the works page in the menu; the two per-item switches; uploading two pictures; descriptions saved on leaving the field; reordering by button, by mouse drag and by keyboard; hiding an item's pictures from its page and from the cards; the gallery with four pictures, small previews, arrows and counter; the full-screen viewer on the fourth picture and its closing with Escape; the media tab with its four switches; replacing the hero picture; hiding the hero; a video recorded in the browser and dropped on the upload area, with its still picture; the hero video playing muted with a working pause button; a new case with two pictures; the temporary case with one picture not being shown; the comparison handle changing how much of «after» is uncovered; the viewer for a case; the global switches hiding pictures, cases and the menu entry; deleting a case and its stored pictures; the clear keeping the owner's hero video and case; everything still there after a reload; and no horizontal scrolling on a phone.

A second headless flow passes 9 of 9 checks on the smaller promises: pressing the text beside a switch changes it like the switch itself; an unsupported file is refused and named while the current hero file stays; a YouTube link is refused for the hero with the reason; an external image link is accepted and replaces the file; pasting a picture from the clipboard uploads it; a video dropped on the upload area replaces the picture and gets a still frame; and with reduced motion requested the hero video stays on its first frame until the play button is pressed.

The earlier flows still pass: demo 24, management 21, sales and operations 22, site request 9, design rules 41.

The other two web test files pass as well (identity 6, contract 3).

## Limits

- Everything is stored in one browser, like the rest of the preview. Pictures and videos are kept as data in the browser's storage, so a browser with little space may refuse large uploads.
- The pilot server does not have the new fields. In the pilot, descriptions, preview copies and the per-item switches are not sent to the server, and the panel says so. They need the contract revision of ADR-0019 in M16.
- An uploaded video is limited to 20 MB, so the hero takes a short clip. A longer video can be linked on an item page (YouTube, Vimeo or a direct file link).
- No measurement of page weight was made after adding the libraries.
- The owner has not yet accepted the look with demo data, or said whether demo data should exist outside the preview.

## Next

M14: the interactive site and the insects layer. Then M15: charts and decision aids in the panel.
