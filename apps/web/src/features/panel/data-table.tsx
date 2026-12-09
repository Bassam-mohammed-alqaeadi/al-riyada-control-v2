"use client"

// One table for every list of the panel. It shows the columns the owner chose, in his order, sorts them, marks the
// record that the side panel is showing, and turns each row into a card on a phone. The columns carry their own
// priority, so a narrow table drops its least important ones before it has to scroll.
import type { KeyboardEvent, MouseEvent, ReactNode } from "react"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import type { PanelColumn } from "./columns"
import type { SortState } from "./table"

type PanelTableProps<T> = {
  caption: string
  rows: readonly T[]
  /** The visible columns, in order. */
  columns: readonly PanelColumn<T>[]
  rowKey: (row: T) => string
  /** The column being sorted and its direction; a table without sortable columns leaves both out. */
  sort?: SortState | null
  onToggleSort?: (key: string) => void
  actions?: (row: T) => ReactNode
  /** The record the side panel is showing. */
  activeKey?: string | null
  onOpen?: (row: T) => void
  /** How a record is named in the label of its selection box. */
  rowLabel?: (row: T) => string
  /** A dense table for long logs. */
  compact?: boolean
  selection?: { selected: readonly string[]; onToggle: (id: string) => void; onToggleAll: (checked: boolean) => void }
}

function HeaderCell<T>({ column, sort, onToggle }: { column: PanelColumn<T>; sort: SortState | null | undefined; onToggle: ((key: string) => void) | undefined }) {
  const active = sort?.key === column.key
  const Icon = active ? (sort?.direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown
  return (
    <th
      scope="col"
      className={column.numeric ? "rp-num" : undefined}
      data-priority={column.priority ?? 1}
      aria-sort={column.sortable ? (active ? (sort?.direction === "asc" ? "ascending" : "descending") : "none") : undefined}
    >
      {column.sortable && onToggle
        ? <button type="button" className="rp-th-sort" onClick={() => onToggle(column.key)}><span>{column.label}</span><Icon size={14} aria-hidden="true" /></button>
        : column.label}
    </th>
  )
}

export function PanelTable<T>({ caption, rows, columns, rowKey, sort = null, onToggleSort, actions, activeKey, onOpen, rowLabel, compact = false, selection }: PanelTableProps<T>) {
  const title = columns.find(column => column.card === "title") ?? columns[0]
  const badge = columns.find(column => column.card === "badge")
  const meta = columns.filter(column => column !== title && column !== badge && column.card !== "hidden")
  const allSelected = selection ? rows.length > 0 && rows.every(row => selection.selected.includes(rowKey(row))) : false
  // Pressing a row opens its record; a press on a control inside the row does its own work.
  const open = (row: T) => (event: MouseEvent<HTMLElement>) => {
    if (!onOpen || (event.target as HTMLElement).closest("button, a, input, label, select")) return
    onOpen(row)
  }
  const label = (row: T) => "تحديد " + (rowLabel?.(row) ?? "السجل")
  // A row that opens a record opens from the keyboard too: Enter or Space, with the same focus ring as any other
  // control. A key pressed on a control inside the row does that control's own work instead.
  const activate = (row: T) => (event: KeyboardEvent<HTMLElement>) => {
    if (!onOpen || (event.key !== "Enter" && event.key !== " ") || (event.target as HTMLElement).closest("button, a, input, label, select")) return
    event.preventDefault()
    onOpen(row)
  }
  const openLabel = (row: T) => "فتح " + (rowLabel?.(row) ?? "السجل")
  return (
    <>
      <div className="rp-table-wrap">
        <table className={compact ? "rp-table rp-table--compact" : "rp-table"}>
          <caption className="rp-sr">{caption}</caption>
          <thead>
            <tr>
              {selection && <th scope="col" className="rp-pick"><input type="checkbox" aria-label="تحديد كل سجلات الصفحة" checked={allSelected} onChange={event => selection.onToggleAll(event.target.checked)} /></th>}
              {columns.map(column => <HeaderCell key={column.key} column={column} sort={sort} onToggle={onToggleSort} />)}
              {actions && <th scope="col" className="rp-actions"><span className="rp-sr">الإجراءات</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => {
              const id = rowKey(row)
              return (
                <tr key={id} data-active={activeKey === id || undefined} data-clickable={onOpen ? true : undefined} onClick={open(row)} tabIndex={onOpen ? 0 : undefined} role={onOpen ? "button" : undefined} aria-label={onOpen ? openLabel(row) : undefined} onKeyDown={activate(row)}>
                  {selection && <td className="rp-pick"><input type="checkbox" aria-label={label(row)} checked={selection.selected.includes(id)} onChange={() => selection.onToggle(id)} /></td>}
                  {columns.map(column => <td key={column.key} className={column.numeric ? "rp-num" : undefined} data-priority={column.priority ?? 1}>{column.render(row)}</td>)}
                  {actions && <td className="rp-actions"><div className="rp-row-actions">{actions(row)}</div></td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="rp-table-cards">
        {rows.map(row => {
          const id = rowKey(row)
          return (
            <article key={id} className="rp-row-card" data-active={activeKey === id || undefined} data-clickable={onOpen ? true : undefined} onClick={open(row)} tabIndex={onOpen ? 0 : undefined} role={onOpen ? "button" : undefined} aria-label={onOpen ? openLabel(row) : undefined} onKeyDown={activate(row)}>
              <div className="rp-row-card-head">
                {selection && <label className="rp-check"><input type="checkbox" aria-label={label(row)} checked={selection.selected.includes(id)} onChange={() => selection.onToggle(id)} /></label>}
                <div className="rp-row-card-title">{title?.render(row)}</div>
                {badge && <div>{badge.render(row)}</div>}
              </div>
              {meta.length > 0 && (
                <dl className="rp-row-card-meta">
                  {meta.map(column => <div key={column.key}><dt>{column.label}</dt><dd className={column.numeric ? "rp-num" : undefined}>{column.render(row)}</dd></div>)}
                </dl>
              )}
              {actions && <div className="rp-row-card-foot">{actions(row)}</div>}
            </article>
          )
        })}
      </div>
    </>
  )
}
