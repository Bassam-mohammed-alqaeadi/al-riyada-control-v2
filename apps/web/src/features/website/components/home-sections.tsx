"use client"

// The sections of the public home page, arranged by the owner: dragged into a new order, moved with the arrow
// buttons, or switched off. The arrangement is part of the website settings, so it is saved with the rest of the page.
import { Fragment } from "react"
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react"
import { PanelButton, PanelSwitch } from "@/features/panel/ui"
import { SortableList, type ItemState } from "@/features/panel/sortable-lazy"
import { HOME_SECTION_IDS, homeSectionLabels, type HomeSectionId } from "@/features/settings/model"

export type HomeSectionEntry = { id: HomeSectionId; visible: boolean }

export function HomeSectionsEditor({ value, onChange, disabled }: { value: HomeSectionEntry[]; onChange: (next: HomeSectionEntry[]) => void; disabled: boolean }) {
  const ids = value.map(entry => entry.id)
  const isDefault = ids.every((id, index) => id === HOME_SECTION_IDS[index]) && value.every(entry => entry.visible)
  const move = (id: HomeSectionId, toIndex: number) => {
    const from = ids.indexOf(id)
    if (from === -1 || toIndex < 0 || toIndex >= value.length || from === toIndex) return
    const next = [...value]
    const [moved] = next.splice(from, 1)
    next.splice(toIndex, 0, moved)
    onChange(next)
  }
  const reorder = (next: string[]) => {
    const kept = next.map(id => value.find(entry => entry.id === id)).filter((entry): entry is HomeSectionEntry => Boolean(entry))
    onChange([...kept, ...value.filter(entry => !next.includes(entry.id))])
  }
  const toggle = (id: HomeSectionId, visible: boolean) => onChange(value.map(entry => entry.id === id ? { ...entry, visible } : entry))
  const row = (entry: HomeSectionEntry, index: number, state?: ItemState) => (
    <li className="rp-site-entry rp-section-row" data-off={entry.visible ? undefined : "true"} {...state?.node}>
      {!disabled && (
        <button type="button" className="rp-btn rp-btn-ghost rp-btn-sm rp-btn-icon rp-widget-grip" aria-label={"تحريك قسم «" + homeSectionLabels[entry.id].title + "»: اسحب بالفأرة أو اضغط مسافة ثم الأسهم"} {...state?.handle}>
          <GripVertical size={15} aria-hidden="true" />
        </button>
      )}
      <div className="rp-section-row-text">
        <strong>{homeSectionLabels[entry.id].title}</strong>
        <small>{homeSectionLabels[entry.id].text}</small>
      </div>
      <PanelSwitch label={entry.visible ? "ظاهر" : "مخفي"} checked={entry.visible} disabled={disabled} onChange={next => toggle(entry.id, next)} />
      <div className="rp-row-actions">
        <PanelButton size="sm" variant="ghost" icon aria-label={"تحريك «" + homeSectionLabels[entry.id].title + "» لأعلى"} disabled={disabled || index === 0} onClick={() => move(entry.id, index - 1)}><ArrowUp size={15} /></PanelButton>
        <PanelButton size="sm" variant="ghost" icon aria-label={"تحريك «" + homeSectionLabels[entry.id].title + "» لأسفل"} disabled={disabled || index === value.length - 1} onClick={() => move(entry.id, index + 1)}><ArrowDown size={15} /></PanelButton>
      </div>
    </li>
  )
  const list = () => <ul className="rp-site-list">{value.map((entry, index) => <Fragment key={entry.id}>{row(entry, index)}</Fragment>)}</ul>
  return (
    <>
      {disabled
        ? list()
        : (
          <SortableList
            items={value.map((entry, index) => ({ id: entry.id, entry, index }))}
            className="rp-site-list"
            onReorder={reorder}
            fallback={list()}
            renderItem={({ entry, index }, state) => row(entry, index, state)}
          />
        )}
      {!disabled && (
        <div className="rp-row-actions">
          <PanelButton size="sm" variant="ghost" disabled={isDefault} onClick={() => onChange(HOME_SECTION_IDS.map(id => ({ id, visible: true })))}>الترتيب الافتراضي</PanelButton>
        </div>
      )}
    </>
  )
}
