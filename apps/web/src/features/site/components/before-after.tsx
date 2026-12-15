"use client"

// One before/after case. The «before» picture fills the frame and the «after» picture is uncovered from the left as
// the handle moves. The handle is a real range input, so a finger, a mouse and the keyboard all move it. The frame
// is laid out left to right on purpose: in Arabic the «before» is read first, on the right.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { Maximize2 } from "lucide-react"
import { mediaAlt, mediaSrc, type CatalogMedia } from "@/features/catalog/model"
import { useReducedMotion } from "../use-reduced-motion"

export function BeforeAfter({ before, after, title, onOpen }: { before: CatalogMedia; after: CatalogMedia; title: string; onOpen: () => void }) {
  const [position, setPosition] = useState(50)
  const reduced = useReducedMotion()
  const figure = useRef<HTMLElement>(null)
  const touched = useRef(false)
  const timers = useRef<number[]>([])
  // The first time the comparison comes into view, the handle leans once towards «after» and back, so the
  // visitor sees it moves — once only, and never after the visitor touched it, and never with less motion.
  useEffect(() => {
    const node = figure.current
    if (!node || reduced || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      if (touched.current) return
      timers.current.push(window.setTimeout(() => { if (!touched.current) setPosition(66) }, 500))
      timers.current.push(window.setTimeout(() => { if (!touched.current) setPosition(50) }, 1400))
    }, { threshold: 0.4 })
    observer.observe(node)
    const pending = timers.current
    return () => { observer.disconnect(); pending.forEach(window.clearTimeout) }
  }, [reduced])
  return (
    <figure ref={figure} className="st-ba" dir="ltr" style={{ "--st-ba-pos": position + "%" } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="st-ba-img" src={mediaSrc(before)} alt={"قبل: " + mediaAlt(before, title)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="st-ba-img st-ba-after" src={mediaSrc(after)} alt={"بعد: " + mediaAlt(after, title)} />
      <span className="st-ba-line" aria-hidden="true"><span className="st-ba-knob" /></span>
      <span className="st-ba-tag st-ba-tag--before" aria-hidden="true">قبل</span>
      <span className="st-ba-tag st-ba-tag--after" aria-hidden="true">بعد</span>
      <input className="st-ba-range" type="range" min={0} max={100} step={1} value={position} aria-label={"مقارنة قبل وبعد: " + title} onPointerDown={() => { touched.current = true; timers.current.forEach(window.clearTimeout) }} onKeyDown={() => { touched.current = true; timers.current.forEach(window.clearTimeout) }} onChange={event => setPosition(event.target.valueAsNumber)} />
      <button type="button" className="st-ba-open" aria-label={"تكبير صورتي «" + title + "»"} onClick={onOpen}><Maximize2 size={16} aria-hidden="true" /></button>
    </figure>
  )
}
