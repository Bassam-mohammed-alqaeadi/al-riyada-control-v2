# M12 — Demo content in the design preview

Status: applied in the design preview, pending owner acceptance. On 2026-12-04 the owner asked: «اريدك ان تعبي كل شيء ببيانات وهميه لكي تتضح الصوره الكامله للمنصه عندما تكون البيانات موجوده». Every part of the preview now opens with data in it, so the whole platform can be judged as it looks when it holds data.

## What the demo fills

| Part | Demo content |
|---|---|
| Catalog | 4 products, 10 services and 5 bundles in 10 demo categories, each item with a drawn cover |
| Sales | 10 requests (RQ-0001 to RQ-0010) in every status, and 6 quotes (QT-0001 to QT-0006) in every status |
| Customers | 8 customers: individuals, companies and government bodies |
| Website texts | Hero title and subtitle, the promise, the announcement, the about text, safety, guarantee, the search-engine title and description, three social links |
| Website figures | 4 reasons to choose the company, 4 figures, 3 reviews |
| Company extras | Working hours, the tax note and the terms; 3 coverage areas |
| Team | 4 members with different permissions, one of them suspended |
| Activity log | 12 entries over three days |

## Rules the demo follows

- Every text, name, figure and review contains «تجريبي», and every identifier starts with `demo-`.
- It fills only what is empty. Anything the owner entered is never overwritten.
- It never touches the confirmed contacts (phone, WhatsApp, email, address), the company name, the slogan or the currency.
- Clearing removes only what is still exactly the demo value. A demo text the owner edited stays, and so does a coverage area he added.
- One action removes all of it: «مسح بيانات المعاينة» on the dashboard, the catalog, the sales or the customers page. The public site keeps a «تحميل بيانات تجريبية» button while the catalog is empty.
- While demo items are present, the panel shows a gold banner and the site's preview bar says the data is demo data.

## When it loads

- On a first visit to a browser that holds nothing (catalog, sales, team, activity log and settings all empty) the demo loads by itself once, after the stored data was read.
- A browser that already holds data is never filled.
- After «مسح بيانات المعاينة» the demo does not come back by itself; the load button is the way to bring it back.
- The choice is remembered in the browser under `riyada-preview-demo-state`.

## What it is not

- It is not the company's data. Prices, figures, reviews, coverage areas, and the safety and guarantee texts are placeholders for the preview; the owner's own statements replace them before anything is published (ADR-0020).
- It is stored in this browser only, like the rest of the preview, and nothing is sent to a server. It is not written to the database, the contract or the seeders.

## Changes outside the demo

- The website editor and the company settings form now take the stored settings when they are replaced from outside the form (demo load, backup restore, clear), so they no longer show an older copy.
- Changes made before the stored data was read are now stored as well, so pressing the load button at once no longer loses the data on the next reload.

## Verification

`npx tsc --noEmit`, `npx eslint src tests`, and the three web test files pass (foundation 34, identity 6, contract 3). A headless Chromium flow for the demo passes 25 of 25 checks: the automatic load on a first visit, every block of the home page and the footer, the reload, the panel banner and figures, the team, the activity log, the counts of requests, quotes, customers and catalog items, the operations board, the website editor and the company form, the owner's own coverage area surviving the clear, the clear emptying the catalog, sales, team, log and site, the demo not returning after the clear, the load button bringing it back, a browser that holds data not being filled, and the early press on the load button being saved when the stored data is slow to read. The earlier flows still pass (management 21, sales and operations 22, site request 9, design rules 42).

## Limits

- The demo lives in one browser on one device, like the rest of the preview.
- The owner has not said whether demo data should exist anywhere beyond the preview; nothing was written outside it.

## Next

The owner's acceptance of the demo content and of the look with data in it. His own content replaces it field by field, and the clear action removes what is left.
