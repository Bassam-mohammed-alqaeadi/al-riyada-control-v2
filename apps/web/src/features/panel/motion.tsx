"use client"

// Motion pieces of the panel. They change the page with transform and opacity (or, for a number, with its text) and
// stop completely when the visitor asks for less motion.

// A figure that counts from the value it had to the new one; the first time it counts from zero. The text is written
// straight into the element, so counting never re-renders the page, and the final value is what the server rendered:
// without JavaScript, or with less motion, the right number is there from the first paint.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Check } from "lucide-react"
import { useReducedMotion } from "@/lib/use-reduced-motion"
import { usePreferences } from "@/lib/preferences/store"

const grouped = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value)

export function PanelCount({ value, format = grouped, duration = 700, delay = 0, className = "" }: { value: number; format?: (value: number) => string; duration?: number; delay?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef<number | null>(null)
  const reduced = useReducedMotion()
  const text = format(value)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const from = shown.current ?? 0
    const first = shown.current === null
    shown.current = value
    if (reduced || !Number.isFinite(value) || from === value) { node.textContent = text; return }
    let frame = 0
    let start = 0
    const step = (now: number) => {
      if (!start) start = now + (first ? delay : 0)
      const progress = Math.min(1, Math.max(0, (now - start) / duration))
      const eased = 1 - Math.pow(1 - progress, 3)
      node.textContent = progress >= 1 ? text : format(from + (value - from) * eased)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    node.textContent = format(from)
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
    // The formatter is read when the count starts; a new one applies with the next value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduced, duration, delay])
  return <span ref={ref} className={"rp-num" + (className ? " " + className : "")}>{text}</span>
}

/** Motion is off when the device asks for less motion or the panel setting says reduced. */
export function usePanelReducedMotion(): boolean {
  const { motion } = usePreferences()
  return useReducedMotion() || motion === "reduced"
}

/**
 * A save that briefly becomes its own confirmation: call markSaved after a successful save and the button
 * shows «تم الحفظ» with a check for a short while, then returns to its normal label. With less motion the
 * state still changes at once, only without the fade.
 */
export function useSavedFlag(duration = 2400): { saved: boolean; markSaved: () => void } {
  const [saved, setSaved] = useState(false)
  const timer = useRef(0)
  const markSaved = useCallback(() => {
    setSaved(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(false), duration)
  }, [duration])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return { saved, markSaved }
}

/** The saved confirmation itself: a check and «تم الحفظ» that fades and rises in over 300ms. */
export function PanelSaved({ show, label = "تم الحفظ" }: { show: boolean; label?: string }) {
  return (
    <span className="rp-saved" data-show={show || undefined} role="status" aria-hidden={!show || undefined}>
      <Check size={16} aria-hidden="true" />{label}
    </span>
  )
}

/**
 * A status badge that crossfades to its new value instead of swapping its text in place: changing statusKey
 * remounts the badge, so the new value fades in over 300ms. Pair it with flashRow on the row.
 */
export function PanelStatusSwap({ statusKey, children }: { statusKey: string; children: ReactNode }) {
  return <span className="rp-status-swap" key={statusKey}>{children}</span>
}

/**
 * Marks a table row as just changed: the row carries a highlight that fades out over 300ms. The class removes
 * itself, so the caller only has to call it on the row after a status change.
 */
export function flashRow(row: HTMLElement | null) {
  if (!row) return
  row.classList.remove("rp-row-flash")
  void row.offsetWidth
  row.classList.add("rp-row-flash")
  window.setTimeout(() => row.classList.remove("rp-row-flash"), 350)
}
