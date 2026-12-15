"use client"

// Table columns the owner controls: which ones are shown and in what order. The choice is kept with the other local
// preview preferences, per table, as plain identifiers; a column the stored choice does not mention keeps its place.
import { Fragment, useMemo, useState, type ReactNode } from "react"
import { Columns3, GripVertical, RotateCcw } from "lucide-react"
import { arrange, emptyArrangement, isDefaultArrangement, withHidden, withMoved } from "./arrangement"
import { PanelButton, PanelModal } from "./ui"
import { PanelMenu, useMenuClose } from "./menu"
import { SortableList } from "./sortable-lazy"
import type { DragHandle, ItemState } from "./sortable"
import { updatePreferences, usePreferences } from "@/lib/preferences/store"
import type { Arrangement } from "@/lib/preferences/definition"

export type PanelColumn<T> = {
  key: string
  label: string
  numeric?: boolean
  sortable?: boolean
  /** How soon the column leaves when the table gets narrow: 1 stays, 2 goes below 500px, 3 below 640px. */
  priority?: 1 | 2 | 3
  /** A locked column is always shown. */
  locked?: boolean
  /** On a phone, where each row is a card: the title, the badge beside it, a labelled value, or nothing. */
  card?: "title" | "badge" | "meta" | "hidden"
  render: (row: T) => ReactNode
}

/** The stored arrangement of the home cards, or of one table's columns, with a way to save a new one. */
export function useArrangement(scope: "home"): [Arrangement, (next: Arrangement) => void]
export function useArrangement(scope: "tables", key: string): [Arrangement, (next: Arrangement) => void]
export function useArrangement(scope: "home" | "tables", key?: string): [Arrangement, (next: Arrangement) => void] {
  const preferences = usePreferences()
  const stored = scope === "home" ? preferences.home : preferences.tables[key ?? ""] ?? emptyArrangement
  const save = (next: Arrangement) => {
    if (scope === "home") updatePreferences({ home: next })
    else updatePreferences({ tables: { ...preferences.tables, [key ?? ""]: next } })
  }
  return [stored, save]
}

export function useColumns<T>(table: string, columns: readonly PanelColumn<T>[]) {
  const [stored, save] = useArrangement("tables", table)
  const ids = useMemo(() => columns.map(column => column.key), [columns])
  const all = useMemo(() => arrange(columns, column => column.key, stored, column => column.locked === true), [columns, stored])
  return {
    all,
    visible: all.filter(entry => !entry.hidden).map(entry => entry.item),
    hiddenCount: all.filter(entry => entry.hidden).length,
    isDefault: isDefaultArrangement(stored, ids),
    setHidden: (key: string, hidden: boolean) => save(withHidden(stored, key, hidden)),
    move: (key: string, toIndex: number) => save(withMoved(stored, ids, key, toIndex)),
    reorder: (order: string[]) => save({ order, hidden: stored.hidden }),
    reset: () => save(emptyArrangement),
  }
}

function ColumnMenuContent<T>({ table, columns }: { table: string; columns: readonly PanelColumn<T>[] }) {
  const state = useColumns(table, columns)
  const close = useMenuClose()
  const [confirmReset, setConfirmReset] = useState(false)
  const items = state.all.map(entry => ({ id: entry.id, entry }))
  const row = (entry: (typeof items)[number]["entry"], handle?: DragHandle, node?: ItemState["node"]) => (
    <div className="rp-colmenu-item" {...node}>
      {handle && <button type="button" className="rp-colmenu-grip" aria-label={"تحريك عمود " + entry.item.label} {...handle}><GripVertical size={15} aria-hidden="true" /></button>}
      <label>
        <input type="checkbox" checked={!entry.hidden} disabled={entry.locked} onChange={event => state.setHidden(entry.id, !event.target.checked)} />
        {entry.item.label}
      </label>
    </div>
  )
  return (
    <>
      <div className="rp-menu-label">الأعمدة: اسحب للترتيب، واختر ما يظهر</div>
      <SortableList
        items={items}
        className="rp-colmenu-list"
        onReorder={state.reorder}
        fallback={<div className="rp-colmenu-list">{items.map(({ id, entry }) => <Fragment key={id}>{row(entry)}</Fragment>)}</div>}
        renderItem={({ entry }, { handle, node }) => row(entry, handle, node)}
      />
      {!state.isDefault && (
        <>
          <div className="rp-menu-sep" />
          <button type="button" className="rp-menu-item" onClick={() => setConfirmReset(true)}><RotateCcw size={15} aria-hidden="true" />إعادة الترتيب الافتراضي</button>
        </>
      )}
      <PanelModal
        open={confirmReset}
        title="إعادة ترتيب الأعمدة الافتراضي"
        onClose={() => setConfirmReset(false)}
        footer={<><PanelButton size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>إلغاء</PanelButton><PanelButton size="sm" variant="danger" onClick={() => { setConfirmReset(false); state.reset(); close() }}>إعادة الترتيب</PanelButton></>}
      >
        <p>ستعود أعمدة هذا الجدول إلى ترتيبها الافتراضي وتظهر كلها، وتُحفظ في هذا المتصفح فوراً.</p>
      </PanelModal>
    </>
  )
}

/** The button that opens the column list of a table, with the number of hidden columns on it. */
export function PanelColumnMenu<T>({ table, columns }: { table: string; columns: readonly PanelColumn<T>[] }) {
  const state = useColumns(table, columns)
  return (
    <PanelMenu
      label="أعمدة الجدول"
      menuClassName="rp-colmenu"
      trigger={<PanelButton variant="ghost" size="sm"><Columns3 size={16} aria-hidden="true" />الأعمدة{state.hiddenCount > 0 && <b className="rp-badge rp-badge-plain rp-num">{state.hiddenCount}</b>}</PanelButton>}
    >
      <ColumnMenuContent table={table} columns={columns} />
    </PanelMenu>
  )
}
