# M09 — Public website (design preview)

Status: design preview, pending owner acceptance. The site is rendered in development and when `PANEL_DESIGN_PREVIEW=true` at runtime (ADR-0020). It has no server behind it: it reads the same preview data as the panel, and nothing a visitor does is sent anywhere.

## What exists

Routes under `apps/web/src/app/(site)`: `/`, `/about`, `/products`, `/products/[category]`, `/services`, `/services/[category]`, `/bundles`, `/bundles/[category]`, `/item/[id]`, `/faq`, `/contact`, `/request`. A public address that does not exist shows the site's own 404 page.

The site shows only what the owner entered:

- catalog items with the status «منشور», and categories that have at least one published item;
- prices as entered (`3,500 YER`, «حسب الطلب»), never an estimated price;
- phone, WhatsApp and map actions only when the numbers and address exist;
- safety, guarantee, statistics, reviews, coverage areas, working hours and the why-us cards only when they are filled in.

Demo content exists for the preview only («تحميل بيانات تجريبية») and is labelled as demo in the item names; «مسح بيانات المعاينة» removes it.

## Owner-directed improvements (2026-12-04)

The owner asked to improve the content and the presentation, starting with the public website. The following was added in this increment:

- Home: a four-step «كيف تطلب الخدمة؟» card beside the hero, quick links to service categories, statistics, services, why-us cards, products (up to four), bundles (up to three), safety and guarantee, reviews, coverage areas, common questions (up to five) and alternating section backgrounds.
- Catalog pages: a search field that matches the Arabic name, the English name, the description and the category after normalising Arabic letters (diacritics, tatweel, hamza forms, ة/ه, ى/ي); every word of a multi-word query must match.
- Item page: an assurance list and three common questions.
- Contact, about and footer: working hours when entered, and a Google Maps search link built from the address.
- Header: phone and WhatsApp become compact actions at narrow widths, and the brand stays on one line.
- Settings version 2: company working hours and up to six why-us entries, with migration from version 1; the website editor shows a ten-item content-completeness checklist.

No company facts were invented. Product data, prices, coverage areas, reviews, safety and guarantee statements come from the owner.

## Verification

`npx tsc --noEmit`, `npx eslint src`, and the three web test files (foundation 30, identity 6, contract 3) pass. Browser checks in headless Chromium at 390, 900/1060 and 1440 px found no console errors and no horizontal overflow; the search, the request form and the persistence of preview data were exercised end to end.

## Not done

- No server-rendered pages and no search-engine metadata per page; the title and description stored in the settings apply only once a server renders them.
- No English version.
- The request form stores the request in the browser (see M10); it does not send it to a server, and the confirmation says so.
- No real content: the owner still has to enter products, prices, coverage areas and the company's own statements.
