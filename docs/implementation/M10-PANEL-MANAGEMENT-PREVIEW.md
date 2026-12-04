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

## Verification

`npx tsc --noEmit`, `npx eslint src tests`, and the three web test files pass (foundation 30 including the activity log model and the stored-data validators, identity 6, contract 3). Headless Chromium flows covered: adding a member and seeing it in the log, loading demo data and finding it after a reload, exporting a backup, clearing the preview, restoring it, filtering and exporting the log, a request sent from the public site reaching the sales section and the log after a reload, and no horizontal overflow at 390 px on the new and changed pages.

## Next in the owner's order

1. Products, requests and customers: bulk actions, CSV export and print for quotes.
2. Operations: the daily view of requests and quotes that need action.
