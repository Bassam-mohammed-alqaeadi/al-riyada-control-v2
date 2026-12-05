"use client"

// Sorting and paging for the panel's tables: a header cell that sorts its column, a pager, and the hook that keeps
// the sort, the page and the page size together.
import { useMemo, useState } from "react"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import { PanelButton } from "./ui"
import { PAGE_SIZES, pageRows, sortRows, toggleSort, type Page, type SortState } from "./table"

/**
 * The rows of one page, in the sorted order, with what is needed to change the sort and the page.
 * `resetKey` names the filters in force; when they change the table goes back to the first page.
 */
export function useTableView<T>(rows: readonly T[], valueOf: (row: T, key: string) => unknown, resetKey: string) {
  const [sort, setSort] = useState<SortState | null>(null)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState<number>(PAGE_SIZES[0])
  const [seen, setSeen] = useState(resetKey)
  if (seen !== resetKey) { setSeen(resetKey); setPage(1) }
  const sorted = useMemo(() => sortRows(rows, sort, valueOf), [rows, sort, valueOf])
  const view = pageRows(sorted, page, size)
  return {
    ...view,
    sort,
    toggle: (key: string) => setSort(current => toggleSort(current, key)),
    setPage,
    setSize: (next: number) => { setSize(next); setPage(1) },
  }
}

/** A column header that sorts the table when it is pressed, and says so to assistive technology. */
export function SortableTh({ label, sortKey, sort, onToggle, numeric }: { label: string; sortKey: string; sort: SortState | null; onToggle: (key: string) => void; numeric?: boolean }) {
  const active = sort?.key === sortKey
  const Icon = active ? (sort?.direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown
  return (
    <th aria-sort={active ? (sort?.direction === "asc" ? "ascending" : "descending") : "none"} className={numeric ? "rp-num" : undefined}>
      <button type="button" className="rp-th-sort" onClick={() => onToggle(sortKey)}>
        <span>{label}</span>
        <Icon size={14} aria-hidden="true" />
      </button>
    </th>
  )
}

/** "Showing 1–10 of 37", the page size, and the previous and next page. Hidden when everything fits on one page. */
export function PanelPager({ view, onPage, onSize }: { view: Page<unknown>; onPage: (page: number) => void; onSize: (size: number) => void }) {
  if (view.total <= PAGE_SIZES[0]) return null
  return (
    <div className="rp-pager">
      <span>عرض <b className="rp-num">{view.from}–{view.to}</b> من <b className="rp-num">{view.total}</b></span>
      <label className="rp-pager-size">
        <span>عدد الصفوف</span>
        <select className="rp-select" value={view.size} onChange={event => onSize(Number(event.target.value))}>
          {PAGE_SIZES.map(size => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
      <div className="rp-pager-buttons">
        <PanelButton size="sm" variant="ghost" disabled={view.page <= 1} onClick={() => onPage(view.page - 1)}>السابق</PanelButton>
        <span className="rp-num rp-pager-count">{view.page} / {view.lastPage}</span>
        <PanelButton size="sm" variant="ghost" disabled={view.page >= view.lastPage} onClick={() => onPage(view.page + 1)}>التالي</PanelButton>
      </div>
    </div>
  )
}
