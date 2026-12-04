# M10 — Panel management in the design preview

Status: design preview, pending owner acceptance. On 2026-12-04 the owner asked to improve the platform's content, presentation and management, and chose this order: the public website first (M09), then all management areas — team, permissions and activity log; products, requests and customers; operations. No backend or contract work is in this increment.

## What exists

### Team, permissions and activity log

- `/admin/team` keeps the members and their per-section permissions (none / view / edit) and adds a one-view permissions summary table for the owner and every member.
- `/admin/activity` is a new section: who did what, in which section, and when, grouped by day, with search, section and actor filters, CSV export and a confirmed clear. It follows the «الفريق» permission.
- The log records additions, edits, deletions, status changes, media changes, settings and website saves, demo data loading and clearing, requests sent from the public site, and backup export and restore.

### Data that survives a reload

- The preview catalog and the sales data (customers, requests, quotes) are stored in the browser's IndexedDB (`riyada-preview`), so what the owner enters is still there after a reload. Settings, team and the activity log stay in `localStorage`.
- Uploaded pictures, videos and documents are read as data URLs so they can be stored and shown again; nothing is uploaded anywhere.
- Stored data is validated before use: items, media, customers, requests and quotes that do not fit their shape are dropped, and a media URL is accepted only when it is `https://`, a `data:` image, video or PDF, or a `blob:` of the current tab.
- When the browser refuses storage (private mode, blocked or full storage), the panel shows a banner and the data tab says so.

### Backup

- `/admin/settings?tab=data` shows how much is stored, exports everything (settings, team, catalog with media, sales, activity log) as one JSON file, and restores from such a file after a confirmation that states what will be replaced.
- The activity log exports to CSV (UTF-8 with a byte-order mark) from its own page.

## Limits

- There is no authentication in the preview. «معاينة ما يراه» is a preview aid, not a security control.
- The activity log is local: whoever uses the browser can edit or clear it. The authoritative log will be kept by the server.
- The data is stored in one browser on one device. It is not synchronised between tabs or devices; the backup file is the way to move it.
- The backup format belongs to the preview and will not be the server's import format.

### Products, requests and customers

- Catalog: select rows or cards and publish, archive or delete them together (with a confirmation for delete); copy an item as a new draft; export the items of the current kind to CSV.
- Sales: export the filtered requests or quotes to CSV; print a quote as a clean A4 page with the company details, the lines, the total, the validity and the company's own notes.
- Customers: export the filtered customers to CSV with the number of their requests and quotes.

### Operations

- `/admin/operations` is a new section with its own permission. It shows the same requests and quotes as the sales section, arranged in four columns (new, under review, quoted, done), with the status change on each card, a link that opens the request or starts a quote in the sales section, the sent quotes whose validity ends within three days or has ended, and the latest activity.
- It adds no data of its own; cancelled requests are not shown on the board.

## Verification

`npx tsc --noEmit`, `npx eslint src tests`, and the three web test files pass (foundation 30 including the activity log model and the stored-data validators, identity 6, contract 3). Headless Chromium flows covered: adding a member and seeing it in the log, loading demo data and finding it after a reload, exporting a backup, clearing the preview, restoring it, filtering and exporting the log, a request sent from the public site reaching the sales section and the log after a reload, bulk archive and delete with a reload, copying an item, CSV export for catalog, requests and customers, printing a quote, changing a status from the operations board and opening a quote from it, and no horizontal overflow at 390 px on the new and changed pages.

## Next

The owner's order for management is covered in the preview. What remains is the owner's content, and the server work he deferred: authentication, the authoritative activity log, and moving the data from the browser to the server (ADR-0019).

The motion and interaction rules applied to the panel and the site afterwards are described in [M11](M11-DESIGN-RULES-APPLICATION.md). The demo content that now fills the preview is described in [M12](M12-DEMO-CONTENT.md).
