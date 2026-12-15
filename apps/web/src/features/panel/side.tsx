"use client"

// The side panel: the record a list is showing. On a wide screen it stands beside the list inside the page, so the
// list stays usable while a record is open; on a tablet and a phone it becomes a sheet over the whole screen. It is a
// native dialog: modal as a sheet (the page behind it is inert), non-modal beside the list. Its width can be dragged.
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, X } from "lucide-react"
import { PanelButton } from "./ui"
import { SIDE_WIDTH_MAX, SIDE_WIDTH_MIN, normalizeSideWidth } from "@/lib/preferences/definition"
import { updatePreferences, usePreferences } from "@/lib/preferences/store"

const NARROW = "(max-width: 1024px)"
const STEP = 16
function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const narrowNow = () => window.matchMedia(NARROW).matches

/** The list and its side panel: one column while the panel is closed, two while it is open, the list alone when the panel takes the whole width. */
export function PanelSplit({ open, wide, children, side }: { open: boolean; wide?: boolean; children: ReactNode; side: ReactNode }) {
  return (
    <div className="rp-split" data-open={open} data-wide={wide || undefined}>
      <div className="rp-split-main">{children}</div>
      {side}
    </div>
  )
}

export function PanelSide({ open, title, subtitle, onClose, children, footer, wide = false, onToggleWide, position, onPrevious, onNext, contentKey, resizable = true, modal = false }: {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  /** The panel takes the whole width and the list is hidden. */
  wide?: boolean
  onToggleWide?: () => void
  /** Which record of the list is shown, for the previous and next buttons. */
  position?: { index: number; total: number }
  onPrevious?: () => void
  onNext?: () => void
  /** Changes when the panel shows another record; the content then arrives with a short fade. */
  contentKey?: string
  resizable?: boolean
  /** Always a sheet over the whole screen, whatever the screen width: for a form opened from inside another panel. */
  modal?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeHandler = useRef(onClose)
  useEffect(() => { closeHandler.current = onClose })
  const narrow = useSyncExternalStore(subscribeNarrow, narrowNow, () => false)
  const sheet = modal || narrow
  const { sideWidth } = usePreferences()
  const [dragWidth, setDragWidth] = useState<number | null>(null)
  const dragged = useRef(0)
  const opener = useRef<HTMLElement | null>(null)
  const isRtl = () => dialog.current !== null && getComputedStyle(dialog.current).direction === "rtl"

  // Open beside the list (non-modal) or as a sheet (modal), and follow a change of the screen width.
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (!open) {
      if (element.open) element.close()
      // Beside the list the browser does not manage the focus, so it goes back to the control that opened the panel.
      const previous = opener.current
      opener.current = null
      if (!sheet && previous?.isConnected) previous.focus()
      return
    }
    if (element.open && element.matches(":modal") === sheet) return
    if (element.open) element.close()
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (sheet) element.showModal()
    else element.show()
    const preferred = element.querySelector<HTMLElement>("[data-autofocus]")
    if (preferred) preferred.focus()
    else if (!sheet) element.focus()
  }, [open, sheet])

  // Escape closes the sheet (through the parent, so the parent stays the one who decides) and, beside the list, the
  // panel itself unless a sheet is open above it.
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const onCancel = (event: Event) => { event.preventDefault(); closeHandler.current() }
    element.addEventListener("cancel", onCancel)
    return () => element.removeEventListener("cancel", onCancel)
  }, [])
  useEffect(() => {
    if (!open || sheet) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog:modal")) return
      closeHandler.current()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, sheet])

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const element = dialog.current
    if (!element || event.button !== 0) return
    event.preventDefault()
    const grip = event.currentTarget
    const rtl = isRtl()
    const startX = event.clientX
    const startWidth = element.getBoundingClientRect().width
    grip.setPointerCapture(event.pointerId)
    grip.setAttribute("data-dragging", "true")
    const move = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientX - startX
      dragged.current = normalizeSideWidth(rtl ? startWidth - delta : startWidth + delta)
      setDragWidth(dragged.current)
    }
    const end = () => {
      grip.removeEventListener("pointermove", move)
      grip.removeEventListener("pointerup", end)
      grip.removeEventListener("pointercancel", end)
      grip.removeAttribute("data-dragging")
      setDragWidth(null)
      updatePreferences({ sideWidth: dragged.current })
    }
    grip.addEventListener("pointermove", move)
    grip.addEventListener("pointerup", end)
    grip.addEventListener("pointercancel", end)
  }
  function keyResize(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
    event.preventDefault()
    const grows = event.key === (isRtl() ? "ArrowLeft" : "ArrowRight") ? STEP : -STEP
    updatePreferences({ sideWidth: normalizeSideWidth(sideWidth + grows) })
  }

  const style = { "--rp-side-w": (dragWidth ?? sideWidth) + "px" } as CSSProperties
  return (
    <dialog ref={dialog} className="rp-side" style={style} aria-label={title} tabIndex={-1}>
      <header className="rp-side-head">
        {narrow && <PanelButton variant="ghost" size="sm" icon aria-label="رجوع" onClick={onClose}><ChevronRight size={18} /></PanelButton>}
        <div className="rp-side-title"><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <div className="rp-side-tools">
          {position && position.total > 1 && (
            <>
              <PanelButton variant="ghost" size="sm" icon aria-label="السجل السابق" disabled={position.index <= 0} onClick={onPrevious}><ChevronRight size={16} /></PanelButton>
              <span className="rp-side-pos rp-num" aria-live="polite">{position.index + 1} / {position.total}</span>
              <PanelButton variant="ghost" size="sm" icon aria-label="السجل التالي" disabled={position.index >= position.total - 1} onClick={onNext}><ChevronLeft size={16} /></PanelButton>
            </>
          )}
          {onToggleWide && !narrow && (
            <PanelButton variant="ghost" size="sm" icon aria-label={wide ? "إرجاع اللوحة بجانب القائمة" : "توسيع اللوحة"} aria-pressed={wide} onClick={onToggleWide}>
              {wide ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </PanelButton>
          )}
          {!narrow && <PanelButton variant="ghost" size="sm" icon aria-label="إغلاق" onClick={onClose}><X size={18} /></PanelButton>}
        </div>
      </header>
      <div className="rp-side-body" key={contentKey}>{children}</div>
      {footer && <div className="rp-side-foot">{footer}</div>}
      {!narrow && resizable && !wide && (
        <div
          className="rp-side-grip"
          role="separator"
          aria-orientation="vertical"
          aria-label="تغيير عرض اللوحة"
          aria-valuenow={sideWidth}
          aria-valuemin={SIDE_WIDTH_MIN}
          aria-valuemax={SIDE_WIDTH_MAX}
          tabIndex={0}
          onPointerDown={startDrag}
          onKeyDown={keyResize}
        />
      )}
    </dialog>
  )
}
