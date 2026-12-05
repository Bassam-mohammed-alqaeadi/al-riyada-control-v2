"use client"

// Motion pieces of the panel. They change the page with transform and opacity (or, for a number, with its text) and
// stop completely when the visitor asks for less motion.

// A figure that counts from the value it had to the new one; the first time it counts from zero. The text is written
// straight into the element, so counting never re-renders the page, and the final value is what the server rendered:
// without JavaScript, or with less motion, the right number is there from the first paint.
import { useLayoutEffect, useRef } from "react"
import { useReducedMotion } from "@/lib/use-reduced-motion"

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
