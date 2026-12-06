"use client"

// The cards of the home page, arranged by the owner: dragged into a new order, moved with the arrow buttons, or
// hidden and shown again. The arrangement is kept with the other local preview preferences.
import { Fragment, useMemo, useState, type ReactNode } from "react"
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from "lucide-react"
import { arrange, emptyArrangement, isDefaultArrangement, withHidden, withMoved } from "./arrangement"
import { useArrangement } from "./columns"
import { PanelButton, PanelModal } from "./ui"
import { SortableList } from "./sortable-lazy"

export type WidgetItem = { id: string; title: string; span?: 1 | 2 | 3; content: ReactNode }

export function WidgetBoard({ widgets, editing, onDone }: { widgets: readonly WidgetItem[]; editing: boolean; onDone: () => void }) {
  const [stored, save] = useArrangement("home")
  const [confirmReset, setConfirmReset] = useState(false)
  const ids = widgets.map(widget => widget.id)
  const arranged = useMemo(() => arrange(widgets, widget => widget.id, stored), [widgets, stored])
  const visible = arranged.filter(entry => !entry.hidden)
  const hidden = arranged.filter(entry => entry.hidden)
  const isDefault = isDefaultArrangement(stored, ids)
  const order = arranged.map(entry => entry.id)
  const move = (id: string, toIndex: number) => save(withMoved(stored, ids, id, toIndex))
  // A hidden card keeps its place in the order, so it returns to it when it is shown again.
  const reorder = (next: string[]) => save({ order: [...next, ...order.filter(id => !next.includes(id))], hidden: stored.hidden })
  const hide = (id: string, value: boolean) => save(withHidden(stored, id, value))
  const tools = (entry: (typeof visible)[number], index: number, handle?: Record<string, unknown>) => (
    <div className="rp-widget-tools">
      {handle && (
        <button type="button" className="rp-btn rp-btn-ghost rp-btn-sm rp-btn-icon rp-widget-grip" aria-label={"تحريك بطاقة «" + entry.item.title + "»: اسحب بالفأرة أو اضغط مسافة ثم الأسهم"} {...handle}>
          <GripVertical size={15} aria-hidden="true" />
        </button>
      )}
      <PanelButton size="sm" variant="ghost" icon aria-label={"تحريك «" + entry.item.title + "» لأعلى"} disabled={index === 0} onClick={() => move(entry.id, index - 1)}><ArrowUp size={15} /></PanelButton>
      <PanelButton size="sm" variant="ghost" icon aria-label={"تحريك «" + entry.item.title + "» لأسفل"} disabled={index === visible.length - 1} onClick={() => move(entry.id, index + 1)}><ArrowDown size={15} /></PanelButton>
      <PanelButton size="sm" variant="ghost" icon aria-label={"إخفاء بطاقة «" + entry.item.title + "»"} onClick={() => hide(entry.id, true)}><EyeOff size={15} /></PanelButton>
    </div>
  )
  const cell = (entry: (typeof visible)[number], index: number, state?: { handle: Record<string, unknown>; node: { ref: (node: HTMLElement | null) => void; style: object } }) => (
    <div className="rp-widget" data-span={entry.item.span === 2 ? 2 : entry.item.span === 3 ? 3 : undefined} {...state?.node}>
      {editing && tools(entry, index, state?.handle)}
      {entry.item.content}
    </div>
  )
  const grid = () => (
    <div className="rp-widgets" data-editing={editing || undefined}>
      {visible.map((entry, index) => <Fragment key={entry.id}>{cell(entry, index)}</Fragment>)}
    </div>
  )
  return (
    <>
      {editing && (
        <div className="rp-customize">
          <strong>ترتيب البطاقات</strong>
          <span>اسحب البطاقة من مقبضها أو استخدم أزرار الأسهم، وأخفِ ما لا تحتاجه. يُحفظ الترتيب في هذا المتصفح.</span>
          <div className="rp-row-actions">
            <PanelButton size="sm" variant="ghost" disabled={isDefault} onClick={() => setConfirmReset(true)}>الترتيب الافتراضي</PanelButton>
            <PanelButton size="sm" onClick={onDone}>تم</PanelButton>
          </div>
        </div>
      )}
      <PanelModal
        open={confirmReset}
        title="الترتيب الافتراضي لبطاقات الرئيسية"
        onClose={() => setConfirmReset(false)}
        footer={<><PanelButton size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>إلغاء</PanelButton><PanelButton size="sm" variant="danger" onClick={() => { setConfirmReset(false); save(emptyArrangement) }}>الترتيب الافتراضي</PanelButton></>}
      >
        <p>ستعود بطاقات الصفحة الرئيسية إلى ترتيبها الافتراضي وتظهر كلها، وتُحفظ في هذا المتصفح فوراً.</p>
      </PanelModal>
      {editing
        ? (
          <SortableList
            grid
            editing
            items={visible.map((entry, index) => ({ id: entry.id, entry, index }))}
            className="rp-widgets"
            onReorder={reorder}
            fallback={grid()}
            renderItem={({ entry, index }, state) => cell(entry, index, state)}
          />
        )
        : grid()}
      {editing && hidden.length > 0 && (
        <section className="rp-card rp-card-pad rp-section">
          <div className="rp-card-head"><div><h2>بطاقات مخفية</h2><p>أظهر أي بطاقة لتعود إلى مكانها في الترتيب.</p></div></div>
          <div className="rp-chips">
            {hidden.map(entry => <PanelButton key={entry.id} size="sm" variant="ghost" onClick={() => hide(entry.id, false)}><Eye size={15} />{entry.item.title}</PanelButton>)}
          </div>
        </section>
      )}
    </>
  )
}
