"use client"

// The sections of the public home page, arranged by the owner: dragged into a new order, moved with the arrow
// buttons, or switched off. The arrangement is part of the website settings, so it is saved with the rest of the page.
import { Fragment, useLayoutEffect, useRef, useState } from "react"
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react"
import { PanelButton, PanelModal, PanelSwitch } from "@/features/panel/ui"
import { SortableList, type ItemState } from "@/features/panel/sortable-lazy"
import { HOME_SECTION_IDS, homeSectionLabels, type HomeSectionId } from "@/features/settings/model"
import { useReducedMotion } from "@/lib/use-reduced-motion"
import { usePreferences } from "@/lib/preferences/store"
import { motionReduced } from "@/features/site/use-reveal"

export type HomeSectionEntry = { id: HomeSectionId; visible: boolean }

export function HomeSectionsEditor({ value, onChange, disabled }: { value: HomeSectionEntry[]; onChange: (next: HomeSectionEntry[]) => void; disabled: boolean }) {
  const [confirmDefault, setConfirmDefault] = useState(false)
  const ids = value.map(entry => entry.id)
  const isDefault = ids.every((id, index) => id === HOME_SECTION_IDS[index]) && value.every(entry => entry.visible)
  // The arrow buttons and «الترتيب الافتراضي» move rows without the drag kit, so the rows would jump to their
  // new places: their positions are captured first and they glide home afterwards (FLIP, transform only,
  // 300ms). Dragging and keyboard dragging go through the drag kit, which animates the move itself, so they
  // capture nothing. With less motion nothing is captured and the rows simply take their new places.
  const { motion } = usePreferences()
  const reduced = motionReduced({ deviceReduced: useReducedMotion(), setting: motion })
  const beforeTops = useRef<Map<string, number> | null>(null)
  const captureTops = () => {
    const tops = new Map<string, number>()
    document.querySelectorAll<HTMLElement>("[data-section]").forEach(row => {
      const id = row.dataset.section
      if (id) tops.set(id, row.getBoundingClientRect().top)
    })
    return tops
  }
  const flipFrom = () => { if (!reduced) beforeTops.current = captureTops() }
  useLayoutEffect(() => {
    const before = beforeTops.current
    beforeTops.current = null
    if (!before || before.size === 0 || reduced) return
    const moved: { row: HTMLElement; delta: number }[] = []
    document.querySelectorAll<HTMLElement>("[data-section]").forEach(row => {
      const id = row.dataset.section
      if (!id) return
      const from = before.get(id)
      if (from === undefined) return
      const delta = from - row.getBoundingClientRect().top
      if (delta !== 0) moved.push({ row, delta })
    })
    if (moved.length === 0) return
    for (const { row, delta } of moved) {
      row.style.transition = "none"
      row.style.transform = "translateY(" + delta + "px)"
    }
    // The offset positions are painted before the return trip starts, so the rows glide instead of jumping.
    void document.body.offsetHeight
    let frame = 0
    const glide = () => {
      if (++frame < 2) { requestAnimationFrame(glide); return }
      for (const { row } of moved) {
        row.style.transition = "transform var(--rp-dur-3) var(--rp-ease)"
        row.style.transform = ""
      }
      window.setTimeout(() => { for (const { row } of moved) { row.style.transition = ""; row.style.transform = "" } }, 350)
    }
    const raf = requestAnimationFrame(glide)
    return () => cancelAnimationFrame(raf)
  }, [value, reduced])
  const move = (id: HomeSectionId, toIndex: number) => {
    const from = ids.indexOf(id)
    if (from === -1 || toIndex < 0 || toIndex >= value.length || from === toIndex) return
    const next = [...value]
    const [moved] = next.splice(from, 1)
    next.splice(toIndex, 0, moved)
    flipFrom()
    onChange(next)
  }
  const reorder = (next: string[]) => {
    const kept = next.map(id => value.find(entry => entry.id === id)).filter((entry): entry is HomeSectionEntry => Boolean(entry))
    onChange([...kept, ...value.filter(entry => !next.includes(entry.id))])
  }
  const toggle = (id: HomeSectionId, visible: boolean) => onChange(value.map(entry => entry.id === id ? { ...entry, visible } : entry))
  const row = (entry: HomeSectionEntry, index: number, state?: ItemState) => (
    <li className="rp-site-entry rp-section-row" data-section={entry.id} data-off={entry.visible ? undefined : "true"} {...state?.node}>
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
          <PanelButton size="sm" variant="ghost" disabled={isDefault} onClick={() => setConfirmDefault(true)}>الترتيب الافتراضي</PanelButton>
        </div>
      )}
      <PanelModal
        open={confirmDefault}
        title="الترتيب الافتراضي لأقسام الرئيسية"
        onClose={() => setConfirmDefault(false)}
        footer={<><PanelButton size="sm" variant="ghost" onClick={() => setConfirmDefault(false)}>إلغاء</PanelButton><PanelButton size="sm" variant="danger" onClick={() => { setConfirmDefault(false); flipFrom(); onChange(HOME_SECTION_IDS.map(id => ({ id, visible: true }))) }}>الترتيب الافتراضي</PanelButton></>}
      >
        <p>سيعود ترتيب أقسام الصفحة الرئيسية وظهورها إلى الوضع الافتراضي: كل الأقسام ظاهرة بالترتيب الأصلي. يسري ذلك في هذه المسودة فقط، ويُحفظ بزر «حفظ التعديلات».</p>
      </PanelModal>
    </>
  )
}
