"use client"

// One before/after case. The «before» picture fills the frame and the «after» picture is uncovered from the left as
// the handle moves. The handle is a real range input, so a finger, a mouse and the keyboard all move it. The frame
// is laid out left to right on purpose: in Arabic the «before» is read first, on the right.
import { useState, type CSSProperties } from "react"
import { Maximize2 } from "lucide-react"
import { mediaAlt, mediaSrc, type CatalogMedia } from "@/features/catalog/model"

export function BeforeAfter({ before, after, title, onOpen }: { before: CatalogMedia; after: CatalogMedia; title: string; onOpen: () => void }) {
  const [position, setPosition] = useState(50)
  return (
    <figure className="st-ba" dir="ltr" style={{ "--st-ba-pos": position + "%" } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="st-ba-img" src={mediaSrc(before)} alt={"قبل: " + mediaAlt(before, title)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="st-ba-img st-ba-after" src={mediaSrc(after)} alt={"بعد: " + mediaAlt(after, title)} />
      <span className="st-ba-line" aria-hidden="true"><span className="st-ba-knob" /></span>
      <span className="st-ba-tag st-ba-tag--before" aria-hidden="true">قبل</span>
      <span className="st-ba-tag st-ba-tag--after" aria-hidden="true">بعد</span>
      <input className="st-ba-range" type="range" min={0} max={100} step={1} value={position} aria-label={"مقارنة قبل وبعد: " + title} onChange={event => setPosition(event.target.valueAsNumber)} />
      <button type="button" className="st-ba-open" aria-label={"تكبير صورتي «" + title + "»"} onClick={onOpen}><Maximize2 size={16} aria-hidden="true" /></button>
    </figure>
  )
}
